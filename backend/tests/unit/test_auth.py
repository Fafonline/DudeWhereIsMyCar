"""Unit tests for auth edge cases."""
import time
import uuid
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.auth.jwt import create_token, decode_token, get_current_user
from tests.conftest import PRIVATE_KEY, PUBLIC_KEY


class TestJWTBasics:
    def test_create_and_decode_token(self):
        user_id = uuid.uuid4()
        email = "test@example.com"
        token = create_token(user_id, email)
        payload = decode_token(token)
        assert payload["sub"] == str(user_id)
        assert payload["email"] == email

    def test_token_has_correct_expiry(self):
        user_id = uuid.uuid4()
        iat = int(time.time())
        token = create_token(user_id, "test@test.com", iat=iat)
        payload = decode_token(token)
        assert payload["exp"] == iat + 86400
        assert payload["iat"] == iat

    def test_expired_token_raises(self):
        import jwt as pyjwt

        user_id = uuid.uuid4()
        # iat in the past beyond expiry
        iat = int(time.time()) - 90000
        token = create_token(user_id, "test@test.com", iat=iat)
        with pytest.raises(pyjwt.ExpiredSignatureError):
            decode_token(token)

    def test_invalid_token_raises(self):
        import jwt as pyjwt

        with pytest.raises(pyjwt.PyJWTError):
            decode_token("not-a-valid-token")


@pytest.mark.asyncio
class TestGetCurrentUser:
    async def test_no_cookie_raises_401(self):
        with pytest.raises(HTTPException) as exc_info:
            await get_current_user(session=None)
        assert exc_info.value.status_code == 401

    async def test_valid_cookie_returns_payload(self):
        user_id = uuid.uuid4()
        token = create_token(user_id, "user@example.com")
        result = await get_current_user(session=token)
        assert result["sub"] == str(user_id)

    async def test_expired_cookie_raises_401(self):
        user_id = uuid.uuid4()
        iat = int(time.time()) - 90000
        token = create_token(user_id, "user@example.com", iat=iat)
        with pytest.raises(HTTPException) as exc_info:
            await get_current_user(session=token)
        assert exc_info.value.status_code == 401

    async def test_garbage_cookie_raises_401(self):
        with pytest.raises(HTTPException) as exc_info:
            await get_current_user(session="garbage.token.here")
        assert exc_info.value.status_code == 401

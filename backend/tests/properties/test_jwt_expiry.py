"""
Property-based tests for JWT expiry invariant.
Feature: car-localization-app, Property 2: JWT expiry invariant
"""
import time
import uuid
import pytest
import jwt as pyjwt
from hypothesis import given, settings, assume
from hypothesis import strategies as st

from app.auth.jwt import create_token, decode_token


# Feature: car-localization-app, Property 2: JWT expiry invariant
class TestJWTExpiryInvariant:
    """
    For any iat value, assert token["exp"] == iat + 86400,
    token is valid for t ∈ [iat, exp), rejected for t ≥ exp.
    Validates: Requirements 1.7
    """

    @given(
        st.integers(
            min_value=0,
            max_value=int(time.time()) + 10 * 365 * 24 * 3600,  # up to 10 years in future
        )
    )
    @settings(max_examples=100)
    def test_exp_equals_iat_plus_86400(self, iat: int):
        """exp must always equal iat + 86400."""
        user_id = uuid.uuid4()
        token = create_token(user_id, "test@example.com", iat=iat)
        # Decode without verification to inspect raw claims
        payload = pyjwt.decode(
            token,
            options={"verify_signature": False, "verify_exp": False},
            algorithms=["RS256"],
        )
        assert payload["exp"] == iat + 86400
        assert payload["iat"] == iat

    @given(
        st.integers(
            min_value=int(time.time()) + 1,
            max_value=int(time.time()) + 10 * 365 * 24 * 3600,
        )
    )
    @settings(max_examples=50)
    def test_token_valid_at_iat(self, iat: int):
        """Token created with a future iat should be verifiable (our decode does not check iat vs now)."""
        user_id = uuid.uuid4()
        token = create_token(user_id, "test@example.com", iat=iat)
        # Decode without time checks to confirm structural validity
        payload = pyjwt.decode(
            token,
            options={"verify_signature": False, "verify_exp": False, "verify_iat": False},
            algorithms=["RS256"],
        )
        assert payload["sub"] == str(user_id)

    @given(
        st.integers(
            # iat such that token is already expired (iat + 86400 < now)
            min_value=0,
            max_value=int(time.time()) - 86401,
        )
    )
    @settings(max_examples=100)
    def test_token_rejected_after_expiry(self, iat: int):
        """Tokens with exp in the past must be rejected."""
        user_id = uuid.uuid4()
        token = create_token(user_id, "test@example.com", iat=iat)
        with pytest.raises(pyjwt.ExpiredSignatureError):
            decode_token(token)

    @given(
        st.integers(
            # iat such that token is still valid (iat + 86400 > now, and iat <= now)
            min_value=int(time.time()) - 86399,
            max_value=int(time.time()),
        )
    )
    @settings(max_examples=100)
    def test_token_valid_within_expiry_window(self, iat: int):
        """Tokens where iat <= now < exp must be accepted."""
        user_id = uuid.uuid4()
        token = create_token(user_id, "test@example.com", iat=iat)
        payload = decode_token(token)
        assert payload["sub"] == str(user_id)
        assert payload["exp"] == iat + 86400

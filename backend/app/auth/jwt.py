import uuid
import time
from typing import Any
import jwt
from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import get_settings


def _get_private_key() -> str:
    key = get_settings().JWT_PRIVATE_KEY
    # Support \n escape sequences in env var strings
    return key.replace("\\n", "\n")


def _get_public_key() -> str:
    key = get_settings().JWT_PUBLIC_KEY
    return key.replace("\\n", "\n")


def create_token(user_id: uuid.UUID, email: str, iat: int | None = None) -> str:
    """Create a signed RS256 JWT. exp = iat + 86400."""
    if iat is None:
        iat = int(time.time())
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "iat": iat,
        "exp": iat + 86400,
    }
    private_key = _get_private_key()
    return jwt.encode(payload, private_key, algorithm="RS256")


def decode_token(token: str) -> dict[str, Any]:
    """Decode and verify an RS256 JWT. Raises jwt.PyJWTError on failure."""
    public_key = _get_public_key()
    return jwt.decode(token, public_key, algorithms=["RS256"])


async def get_current_user(
    session: Cookie(default=None) = None,  # type: ignore[assignment]
):
    """
    FastAPI dependency. Reads the 'session' HttpOnly cookie, validates the JWT,
    and returns the decoded payload dict.
    Raises 401 if the cookie is absent, expired, or invalid.
    """
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    try:
        payload = decode_token(session)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session",
        )
    return payload

import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from authlib.integrations.starlette_client import OAuth
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError

from app.config import get_settings
from app.db import get_db
from app.models import User
from app.auth.jwt import create_token

router = APIRouter(prefix="/auth", tags=["auth"])

oauth = OAuth()


def _setup_oauth():
    settings = get_settings()
    oauth.register(
        name="google",
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={
            "scope": "openid email profile",
        },
    )


_setup_oauth()


async def _upsert_user(
    db: AsyncSession,
    google_sub: str,
    email: str,
    display_name: str,
) -> User:
    """
    Insert or update a User row. Returns the User.
    On first call: creates the row.
    On subsequent calls with the same google_sub: updates last_seen_at and returns existing user.
    """
    result = await db.execute(select(User).where(User.google_sub == google_sub))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            google_sub=google_sub,
            email=email,
            display_name=display_name,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    else:
        user.last_seen_at = datetime.now(timezone.utc)
        user.email = email
        user.display_name = display_name
        await db.commit()
        await db.refresh(user)

    return user


@router.get("/google")
async def google_login(request: Request):
    """Redirect the browser to Google's OAuth consent screen."""
    settings = get_settings()
    redirect_uri = settings.GOOGLE_REDIRECT_URI
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Handle the OAuth callback from Google.
    Exchange the code for tokens, upsert the user, set JWT cookie, redirect to /cars.
    """
    settings = get_settings()
    frontend_url = settings.FRONTEND_URL

    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as exc:
        # User cancelled or provider error
        error_msg = str(exc)
        if "access_denied" in error_msg.lower() or "cancelled" in error_msg.lower():
            # Silent return for cancellation
            return RedirectResponse(url=f"{frontend_url}/")
        return RedirectResponse(url=f"{frontend_url}/?error=oauth_failed")

    user_info = token.get("userinfo")
    if not user_info:
        return RedirectResponse(url=f"{frontend_url}/?error=missing_user_info")

    google_sub = user_info.get("sub")
    email = user_info.get("email", "")
    display_name = user_info.get("name") or user_info.get("email", "")

    if not google_sub:
        return RedirectResponse(url=f"{frontend_url}/?error=missing_sub")

    try:
        user = await _upsert_user(db, google_sub, email, display_name)
    except SQLAlchemyError:
        return RedirectResponse(url=f"{frontend_url}/?error=db_error")

    jwt_token = create_token(user.id, email)

    response = RedirectResponse(url=f"{frontend_url}/cars", status_code=302)
    response.set_cookie(
        key="session",
        value=jwt_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
        max_age=86400,
        path="/",
    )
    return response


@router.post("/signout", status_code=204)
async def signout(response: Response):
    """Clear the session cookie and return 204."""
    settings = get_settings()
    response.delete_cookie(
        key="session",
        path="/",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
    )
    return Response(status_code=204)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.config import get_settings
from app.auth.routes import router as auth_router
from app.routers.cars import router as cars_router
from app.routers.locations import router as locations_router
from app.routers.known_places import router as known_places_router
from app.routers.users import router as users_router

settings = get_settings()

app = FastAPI(
    title="Dude Where Is My Car",
    description="Car localization API",
    version="0.1.0",
)

# Session middleware required by Authlib for OAuth state
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.SESSION_SECRET,
    same_site="lax",
    https_only=False,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(cars_router)
app.include_router(locations_router)
app.include_router(known_places_router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}

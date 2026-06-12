import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import SQLAlchemyError

from app.auth.jwt import get_current_user
from app.db import get_db
from app.services.known_place_service import KnownPlaceService

router = APIRouter(prefix="/known-places", tags=["known-places"])


class KnownPlaceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Place name cannot be blank")
        return v


class KnownPlacePatch(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Place name cannot be blank")
        return v


class KnownPlaceResponse(BaseModel):
    id: uuid.UUID
    name: str
    latitude: float
    longitude: float
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


@router.get("", response_model=list[KnownPlaceResponse])
async def list_known_places(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = KnownPlaceService(db)
        user_id = uuid.UUID(current_user["sub"])
        return await service.list_places(user_id)
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.post("", response_model=KnownPlaceResponse, status_code=status.HTTP_201_CREATED)
async def create_known_place(
    body: KnownPlaceCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = KnownPlaceService(db)
        user_id = uuid.UUID(current_user["sub"])
        place = await service.create_place(user_id, body.name, body.latitude, body.longitude)
        return place
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.patch("/{place_id}", response_model=KnownPlaceResponse)
async def rename_known_place(
    place_id: uuid.UUID,
    body: KnownPlacePatch,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = KnownPlaceService(db)
        user_id = uuid.UUID(current_user["sub"])
        place = await service.rename_place(user_id, place_id, body.name)
        return place
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.delete("/{place_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_known_place(
    place_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = KnownPlaceService(db)
        user_id = uuid.UUID(current_user["sub"])
        await service.delete_place(user_id, place_id)
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )

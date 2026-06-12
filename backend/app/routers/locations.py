import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import SQLAlchemyError

from app.auth.jwt import get_current_user
from app.db import get_db
from app.services.car_service import CarService
from app.services.location_service import LocationService

router = APIRouter(prefix="/cars", tags=["locations"])


class LocationCreate(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    accuracy_meters: float | None = Field(default=None, ge=0)


class LocationResponse(BaseModel):
    id: uuid.UUID
    car_id: uuid.UUID
    latitude: float
    longitude: float
    accuracy_meters: float | None
    saved_at: datetime

    model_config = {"from_attributes": True}


@router.get("/{car_id}/location", response_model=LocationResponse)
async def get_location(
    car_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        car_service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        # Ensure car belongs to user
        await car_service.get_car(user_id, car_id)
        loc_service = LocationService(db)
        location = await loc_service.get_location(car_id)
        if location is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No location saved for this car",
            )
        return location
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.post("/{car_id}/location", response_model=LocationResponse, status_code=status.HTTP_201_CREATED)
async def save_location(
    car_id: uuid.UUID,
    body: LocationCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        car_service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        # Ensure car belongs to user
        await car_service.get_car(user_id, car_id)
        loc_service = LocationService(db)
        location = await loc_service.save_location(
            car_id, body.latitude, body.longitude, body.accuracy_meters
        )
        return location
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.delete("/{car_id}/location", status_code=status.HTTP_204_NO_CONTENT)
async def delete_location(
    car_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        car_service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        await car_service.get_car(user_id, car_id)
        loc_service = LocationService(db)
        await loc_service.delete_location(car_id)
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )

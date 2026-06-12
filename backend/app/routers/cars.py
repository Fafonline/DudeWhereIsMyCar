import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import SQLAlchemyError

from app.auth.jwt import get_current_user
from app.db import get_db
from app.services.car_service import CarService

router = APIRouter(prefix="/cars", tags=["cars"])


class CarCreate(BaseModel):
    nickname: str = Field(..., min_length=1, max_length=30)
    plate_number: str | None = Field(default=None, max_length=20)

    @field_validator("nickname")
    @classmethod
    def nickname_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Nickname cannot be blank")
        return v

    @field_validator("plate_number")
    @classmethod
    def plate_not_blank(cls, v: str | None) -> str | None:
        if v is not None and not v.strip():
            raise ValueError("Plate number cannot be blank")
        return v


class CarResponse(BaseModel):
    id: uuid.UUID
    nickname: str
    plate_number: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


@router.get("", response_model=list[CarResponse])
async def list_cars(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        return await service.list_cars(user_id)
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.post("", response_model=CarResponse, status_code=status.HTTP_201_CREATED)
async def create_car(
    body: CarCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        car = await service.register_car(user_id, body.nickname, body.plate_number)
        return car
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )


@router.delete("/{car_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_car(
    car_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        service = CarService(db)
        user_id = uuid.UUID(current_user["sub"])
        await service.delete_car(user_id, car_id)
    except KeyError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service temporarily unavailable",
        )

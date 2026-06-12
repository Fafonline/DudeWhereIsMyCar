import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError

from app.models import Car, Location


class CarService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_cars(self, user_id: uuid.UUID) -> list[Car]:
        result = await self.db.execute(
            select(Car).where(Car.user_id == user_id).order_by(Car.created_at)
        )
        return list(result.scalars().all())

    async def register_car(
        self,
        user_id: uuid.UUID,
        nickname: str,
        plate_number: str | None = None,
    ) -> Car:
        # Validate nickname
        stripped = nickname.strip() if nickname else ""
        if len(stripped) == 0:
            raise ValueError("Nickname cannot be empty or blank")
        if len(nickname) > 30:
            raise ValueError("Nickname must be 30 characters or fewer")

        # Validate plate_number if provided
        if plate_number is not None:
            plate_stripped = plate_number.strip()
            if len(plate_stripped) == 0:
                raise ValueError("Plate number cannot be blank")
            if len(plate_number) > 20:
                raise ValueError("Plate number must be 20 characters or fewer")

        # Check 10-car limit
        count_result = await self.db.execute(
            select(func.count()).select_from(Car).where(Car.user_id == user_id)
        )
        count = count_result.scalar_one()
        if count >= 10:
            raise ValueError("Maximum of 10 cars reached")

        # Check nickname uniqueness
        existing = await self.db.execute(
            select(Car).where(Car.user_id == user_id, Car.nickname == nickname)
        )
        if existing.scalar_one_or_none() is not None:
            raise LookupError("Nickname already in use")

        car = Car(user_id=user_id, nickname=nickname, plate_number=plate_number or None)
        self.db.add(car)
        try:
            await self.db.commit()
        except IntegrityError:
            await self.db.rollback()
            raise LookupError("Nickname already in use")
        await self.db.refresh(car)
        return car

    async def get_car(self, user_id: uuid.UUID, car_id: uuid.UUID) -> Car:
        result = await self.db.execute(
            select(Car).where(Car.id == car_id, Car.user_id == user_id)
        )
        car = result.scalar_one_or_none()
        if car is None:
            raise KeyError("Car not found")
        return car

    async def delete_car(self, user_id: uuid.UUID, car_id: uuid.UUID) -> None:
        car = await self.get_car(user_id, car_id)
        await self.db.delete(car)
        await self.db.commit()

import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import Location


class LocationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def save_location(
        self,
        car_id: uuid.UUID,
        lat: float,
        lon: float,
        accuracy_meters: float | None = None,
    ) -> Location:
        # Validate coordinates
        if not (-90 <= lat <= 90):
            raise ValueError(f"Latitude {lat} is out of range [-90, 90]")
        if not (-180 <= lon <= 180):
            raise ValueError(f"Longitude {lon} is out of range [-180, 180]")

        # Upsert: one location per car
        result = await self.db.execute(
            select(Location).where(Location.car_id == car_id)
        )
        existing = result.scalar_one_or_none()

        if existing is not None:
            existing.latitude = lat
            existing.longitude = lon
            existing.accuracy_meters = accuracy_meters
            existing.saved_at = datetime.now(timezone.utc)
            await self.db.commit()
            await self.db.refresh(existing)
            return existing
        else:
            location = Location(
                car_id=car_id,
                latitude=lat,
                longitude=lon,
                accuracy_meters=accuracy_meters,
                saved_at=datetime.now(timezone.utc),
            )
            self.db.add(location)
            try:
                await self.db.commit()
            except IntegrityError:
                await self.db.rollback()
                # Race condition: someone else saved while we were checking
                result2 = await self.db.execute(
                    select(Location).where(Location.car_id == car_id)
                )
                existing2 = result2.scalar_one_or_none()
                if existing2 is not None:
                    existing2.latitude = lat
                    existing2.longitude = lon
                    existing2.accuracy_meters = accuracy_meters
                    existing2.saved_at = datetime.now(timezone.utc)
                    await self.db.commit()
                    await self.db.refresh(existing2)
                    return existing2
                raise
            await self.db.refresh(location)
            return location

    async def get_location(self, car_id: uuid.UUID) -> Location | None:
        result = await self.db.execute(
            select(Location).where(Location.car_id == car_id)
        )
        return result.scalar_one_or_none()

    async def delete_location(self, car_id: uuid.UUID) -> None:
        location = await self.get_location(car_id)
        if location is not None:
            await self.db.delete(location)
            await self.db.commit()

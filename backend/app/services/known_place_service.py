import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import KnownPlace


class KnownPlaceService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_places(self, user_id: uuid.UUID) -> list[KnownPlace]:
        result = await self.db.execute(
            select(KnownPlace).where(KnownPlace.user_id == user_id).order_by(KnownPlace.created_at)
        )
        return list(result.scalars().all())

    async def create_place(
        self,
        user_id: uuid.UUID,
        name: str,
        lat: float,
        lon: float,
    ) -> KnownPlace:
        # Validate name
        stripped = name.strip() if name else ""
        if len(stripped) == 0:
            raise ValueError("Place name cannot be empty or blank")
        if len(name) > 50:
            raise ValueError("Place name must be 50 characters or fewer")

        # Validate coordinates
        if not (-90 <= lat <= 90):
            raise ValueError(f"Latitude {lat} is out of range [-90, 90]")
        if not (-180 <= lon <= 180):
            raise ValueError(f"Longitude {lon} is out of range [-180, 180]")

        # Check name uniqueness
        existing = await self.db.execute(
            select(KnownPlace).where(
                KnownPlace.user_id == user_id, KnownPlace.name == name
            )
        )
        if existing.scalar_one_or_none() is not None:
            raise LookupError("Place name already in use")

        place = KnownPlace(user_id=user_id, name=name, latitude=lat, longitude=lon)
        self.db.add(place)
        try:
            await self.db.commit()
        except IntegrityError:
            await self.db.rollback()
            raise LookupError("Place name already in use")
        await self.db.refresh(place)
        return place

    async def get_place(self, user_id: uuid.UUID, place_id: uuid.UUID) -> KnownPlace:
        result = await self.db.execute(
            select(KnownPlace).where(
                KnownPlace.id == place_id, KnownPlace.user_id == user_id
            )
        )
        place = result.scalar_one_or_none()
        if place is None:
            raise KeyError("Known place not found")
        return place

    async def rename_place(
        self,
        user_id: uuid.UUID,
        place_id: uuid.UUID,
        new_name: str,
    ) -> KnownPlace:
        # Validate new name
        stripped = new_name.strip() if new_name else ""
        if len(stripped) == 0:
            raise ValueError("Place name cannot be empty or blank")
        if len(new_name) > 50:
            raise ValueError("Place name must be 50 characters or fewer")

        place = await self.get_place(user_id, place_id)

        # Check uniqueness for new name (excluding current place)
        if place.name != new_name:
            existing = await self.db.execute(
                select(KnownPlace).where(
                    KnownPlace.user_id == user_id,
                    KnownPlace.name == new_name,
                )
            )
            if existing.scalar_one_or_none() is not None:
                raise LookupError("Place name already in use")

        place.name = new_name
        place.updated_at = datetime.now(timezone.utc)
        try:
            await self.db.commit()
        except IntegrityError:
            await self.db.rollback()
            raise LookupError("Place name already in use")
        await self.db.refresh(place)
        return place

    async def delete_place(self, user_id: uuid.UUID, place_id: uuid.UUID) -> None:
        place = await self.get_place(user_id, place_id)
        await self.db.delete(place)
        await self.db.commit()

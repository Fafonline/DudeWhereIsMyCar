import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    String, Float, DateTime, ForeignKey, UniqueConstraint,
    CheckConstraint, UUID as SAUUID
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    google_sub: Mapped[str] = mapped_column(String(256), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(256), nullable=False)
    display_name: Mapped[str] = mapped_column(String(256), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    cars: Mapped[list["Car"]] = relationship("Car", back_populates="user", cascade="all, delete-orphan")
    known_places: Mapped[list["KnownPlace"]] = relationship(
        "KnownPlace", back_populates="user", cascade="all, delete-orphan"
    )


class Car(Base):
    __tablename__ = "cars"

    id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    nickname: Mapped[str] = mapped_column(String(30), nullable=False)
    plate_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="cars")
    location: Mapped["Location | None"] = relationship(
        "Location", back_populates="car", uselist=False, cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("user_id", "nickname", name="uq_car_user_nickname"),
        CheckConstraint("length(trim(nickname)) >= 1", name="ck_car_nickname_nonempty"),
        CheckConstraint("length(nickname) <= 30", name="ck_car_nickname_maxlen"),
        CheckConstraint(
            "plate_number IS NULL OR (length(trim(plate_number)) >= 1 AND length(plate_number) <= 20)",
            name="ck_car_plate_len"
        ),
    )


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    car_id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True),
        ForeignKey("cars.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    accuracy_meters: Mapped[float | None] = mapped_column(Float, nullable=True)
    saved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    car: Mapped["Car"] = relationship("Car", back_populates="location")

    __table_args__ = (
        CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_location_lat"),
        CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_location_lon"),
    )


class KnownPlace(Base):
    __tablename__ = "known_places"

    id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        SAUUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="known_places")

    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_knownplace_user_name"),
        CheckConstraint("length(trim(name)) >= 1", name="ck_knownplace_name_nonempty"),
        CheckConstraint("length(name) <= 50", name="ck_knownplace_name_maxlen"),
        CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_knownplace_lat"),
        CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_knownplace_lon"),
    )

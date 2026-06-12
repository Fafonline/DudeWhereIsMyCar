"""initial schema

Revision ID: 001
Revises:
Create Date: 2024-01-01 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users table
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("google_sub", sa.String(256), nullable=False, unique=True),
        sa.Column("email", sa.String(256), nullable=False),
        sa.Column("display_name", sa.String(256), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_google_sub", "users", ["google_sub"])

    # Cars table
    op.create_table(
        "cars",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("nickname", sa.String(30), nullable=False),
        sa.Column("plate_number", sa.String(20), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "nickname", name="uq_car_user_nickname"),
        sa.CheckConstraint("length(trim(nickname)) >= 1", name="ck_car_nickname_nonempty"),
        sa.CheckConstraint("length(nickname) <= 30", name="ck_car_nickname_maxlen"),
        sa.CheckConstraint(
            "plate_number IS NULL OR (length(trim(plate_number)) >= 1 AND length(plate_number) <= 20)",
            name="ck_car_plate_len",
        ),
    )
    op.create_index("ix_cars_user_id", "cars", ["user_id"])

    # Locations table
    op.create_table(
        "locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "car_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("cars.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("latitude", sa.Float, nullable=False),
        sa.Column("longitude", sa.Float, nullable=False),
        sa.Column("accuracy_meters", sa.Float, nullable=True),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_location_lat"),
        sa.CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_location_lon"),
    )
    op.create_index("ix_locations_car_id", "locations", ["car_id"])

    # Known places table
    op.create_table(
        "known_places",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(50), nullable=False),
        sa.Column("latitude", sa.Float, nullable=False),
        sa.Column("longitude", sa.Float, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "name", name="uq_knownplace_user_name"),
        sa.CheckConstraint("length(trim(name)) >= 1", name="ck_knownplace_name_nonempty"),
        sa.CheckConstraint("length(name) <= 50", name="ck_knownplace_name_maxlen"),
        sa.CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_knownplace_lat"),
        sa.CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_knownplace_lon"),
    )
    op.create_index("ix_known_places_user_id", "known_places", ["user_id"])


def downgrade() -> None:
    op.drop_table("known_places")
    op.drop_table("locations")
    op.drop_table("cars")
    op.drop_table("users")

"""importance_int_to_float

Revision ID: b1a2c3d4e5f6
Revises: 06537c80c919
Create Date: 2026-03-03

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b1a2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '06537c80c919'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """importance 字段从 Integer 改为 Float，修复衰减计算精度丢失 bug"""
    op.alter_column(
        'avatar_memory',
        'importance',
        existing_type=sa.Integer(),
        type_=sa.Float(),
        existing_nullable=True,
    )


def downgrade() -> None:
    """回退: importance 字段从 Float 改回 Integer"""
    op.alter_column(
        'avatar_memory',
        'importance',
        existing_type=sa.Float(),
        type_=sa.Integer(),
        existing_nullable=True,
    )

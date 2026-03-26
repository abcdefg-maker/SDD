"""baseline: users 表已存在

Revision ID: 001_baseline
Revises:
Create Date: 2026-03-04

"""
from typing import Sequence, Union

# revision identifiers, used by Alembic.
revision: str = '001_baseline'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # users 表已存在于数据库中，此为基线迁移
    pass


def downgrade() -> None:
    pass

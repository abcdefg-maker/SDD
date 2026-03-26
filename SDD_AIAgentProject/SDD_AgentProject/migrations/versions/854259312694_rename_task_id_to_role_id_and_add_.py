"""rename task_id to role_id and add composite unique

Revision ID: 854259312694
Revises: aa0bd1ea7c7a
Create Date: 2026-02-11 17:24:08.367200

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '854259312694'
down_revision: Union[str, Sequence[str], None] = 'aa0bd1ea7c7a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # avatar_chat_history: rename task_id -> role_id
    op.drop_index('idx_task_session', table_name='avatar_chat_history')
    op.alter_column('avatar_chat_history', 'task_id',
                    new_column_name='role_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='角色ID')
    op.create_index('idx_role_session', 'avatar_chat_history', ['role_id', 'session_id'], unique=False)

    # avatar_memory: rename task_id -> role_id
    op.drop_index('idx_task_id', table_name='avatar_memory')
    op.alter_column('avatar_memory', 'task_id',
                    new_column_name='role_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='角色ID')
    op.create_index('idx_role_id', 'avatar_memory', ['role_id'], unique=False)

    # avatar_profile: rename task_id -> role_id, change unique constraint
    op.drop_index('task_id', table_name='avatar_profile')
    op.alter_column('avatar_profile', 'task_id',
                    new_column_name='role_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='角色唯一标识')
    op.create_unique_constraint('uq_role_version', 'avatar_profile', ['role_id', 'version'])


def downgrade() -> None:
    """Downgrade schema."""
    # avatar_profile: revert role_id -> task_id
    op.drop_constraint('uq_role_version', 'avatar_profile', type_='unique')
    op.alter_column('avatar_profile', 'role_id',
                    new_column_name='task_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='业务唯一标识')
    op.create_index('task_id', 'avatar_profile', ['task_id'], unique=True)

    # avatar_memory: revert role_id -> task_id
    op.drop_index('idx_role_id', table_name='avatar_memory')
    op.alter_column('avatar_memory', 'role_id',
                    new_column_name='task_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='分身ID')
    op.create_index('idx_task_id', 'avatar_memory', ['task_id'], unique=False)

    # avatar_chat_history: revert role_id -> task_id
    op.drop_index('idx_role_session', table_name='avatar_chat_history')
    op.alter_column('avatar_chat_history', 'role_id',
                    new_column_name='task_id',
                    existing_type=sa.String(length=64),
                    existing_nullable=False,
                    comment='分身ID')
    op.create_index('idx_task_session', 'avatar_chat_history', ['task_id', 'session_id'], unique=False)

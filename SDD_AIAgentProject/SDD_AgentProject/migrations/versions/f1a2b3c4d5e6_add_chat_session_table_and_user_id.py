"""add chat_session table and user_id to chat_history

Revision ID: f1a2b3c4d5e6
Revises: a1b2c3d4e5f7
Create Date: 2026-03-04
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f1a2b3c4d5e6'
down_revision = 'a1b2c3d4e5f7'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. 创建 avatar_chat_session 表
    op.create_table(
        'avatar_chat_session',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('session_id', sa.String(64), nullable=False),
        sa.Column('role_id', sa.String(64), nullable=False),
        sa.Column('user_id', sa.String(64), nullable=False),
        sa.Column('message_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id'),
    )
    op.create_index('idx_session_role_id', 'avatar_chat_session', ['role_id'])
    op.create_index('idx_session_user_id', 'avatar_chat_session', ['user_id'])
    op.create_index('idx_session_updated_at', 'avatar_chat_session', ['updated_at'])

    # 2. avatar_chat_history 新增 user_id 列
    op.add_column(
        'avatar_chat_history',
        sa.Column('user_id', sa.String(64), nullable=False, server_default=''),
    )
    op.create_index('idx_chat_user_id', 'avatar_chat_history', ['user_id'])


def downgrade() -> None:
    op.drop_index('idx_chat_user_id', table_name='avatar_chat_history')
    op.drop_column('avatar_chat_history', 'user_id')
    op.drop_index('idx_session_updated_at', table_name='avatar_chat_session')
    op.drop_index('idx_session_user_id', table_name='avatar_chat_session')
    op.drop_index('idx_session_role_id', table_name='avatar_chat_session')
    op.drop_table('avatar_chat_session')

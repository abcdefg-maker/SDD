"""refactor memory architecture

Revision ID: bc31f3541bab
Revises: g2b3c4d5e6f7
Create Date: 2026-03-12 19:46:47.549849

Changes:
- CREATE TABLE avatar_historical_memory (中期记忆)
- CREATE TABLE avatar_long_term_memory (长期记忆)
- ADD COLUMN avatar_chat_history.is_distilled (蒸馏标记)
- ADD INDEX idx_role_session_distilled
- DROP TABLE avatar_episodic_memory (废弃)
- DROP TABLE avatar_memory (废弃)
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'bc31f3541bab'
down_revision: Union[str, Sequence[str], None] = 'g2b3c4d5e6f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 1. 新增历史记忆表（中期记忆）
    op.create_table('avatar_historical_memory',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('role_id', sa.String(length=64), nullable=False, comment='分身ID'),
        sa.Column('user_id', sa.String(length=64), nullable=False, comment='用户ID'),
        sa.Column('memory', sa.Text(), nullable=False, comment='记忆内容'),
        sa.Column('importance', sa.Integer(), nullable=False, comment='重要性 1-10'),
        sa.Column('repeat_count', sa.Integer(), nullable=False, comment='重复次数'),
        sa.Column('is_reflected', sa.Boolean(), nullable=False, comment='是否已反思晋升'),
        sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_historical_role_user_reflected', 'avatar_historical_memory',
                     ['role_id', 'user_id', 'is_reflected'], unique=False)

    # 2. 新增长期记忆表
    op.create_table('avatar_long_term_memory',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('role_id', sa.String(length=64), nullable=False, comment='分身ID'),
        sa.Column('user_id', sa.String(length=64), nullable=False, comment='用户ID'),
        sa.Column('memory', sa.Text(), nullable=False, comment='记忆内容'),
        sa.Column('importance', sa.Integer(), nullable=False, comment='重要性 1-10'),
        sa.Column('repeat_count', sa.Integer(), nullable=False, comment='重复次数'),
        sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
        sa.Column('updated_at', sa.DateTime(), nullable=False, comment='最后更新时间'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_long_term_role_user', 'avatar_long_term_memory',
                     ['role_id', 'user_id'], unique=False)

    # 3. avatar_chat_history 新增 is_distilled 字段 + 索引
    op.add_column('avatar_chat_history',
                  sa.Column('is_distilled', sa.Boolean(), nullable=False,
                            server_default=sa.text('0'), comment='是否已蒸馏'))
    op.create_index('idx_role_session_distilled', 'avatar_chat_history',
                     ['role_id', 'session_id', 'is_distilled'], unique=False)

    # 4. DROP 废弃的旧表
    op.drop_index('idx_episodic_role_id', table_name='avatar_episodic_memory')
    op.drop_table('avatar_episodic_memory')
    op.drop_table('avatar_memory')


def downgrade() -> None:
    """Downgrade schema."""
    # 1. 恢复旧表 avatar_memory
    op.create_table('avatar_memory',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('role_id', sa.String(length=64), nullable=False),
        sa.Column('user_id', sa.String(length=64), nullable=False),
        sa.Column('memory_type', sa.String(length=32), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('importance', sa.Float(), nullable=True),
        sa.Column('keywords', sa.String(length=512), nullable=True),
        sa.Column('last_accessed_at', sa.DateTime(), server_default=sa.func.now(), nullable=True),
        sa.Column('access_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # 2. 恢复旧表 avatar_episodic_memory
    op.create_table('avatar_episodic_memory',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('role_id', sa.String(length=64), nullable=False, comment='角色ID'),
        sa.Column('session_id', sa.String(length=64), nullable=False, comment='会话ID'),
        sa.Column('summary', sa.Text(), nullable=False, comment='会话摘要'),
        sa.Column('topics', sa.String(length=512), nullable=False, comment='主题关键词逗号分隔'),
        sa.Column('message_count', sa.Integer(), nullable=False, comment='原始消息条数'),
        sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id')
    )
    op.create_index('idx_episodic_role_id', 'avatar_episodic_memory', ['role_id'], unique=False)

    # 3. 移除 avatar_chat_history.is_distilled 字段 + 索引
    op.drop_index('idx_role_session_distilled', table_name='avatar_chat_history')
    op.drop_column('avatar_chat_history', 'is_distilled')

    # 4. DROP 新表
    op.drop_index('idx_long_term_role_user', table_name='avatar_long_term_memory')
    op.drop_table('avatar_long_term_memory')
    op.drop_index('idx_historical_role_user_reflected', table_name='avatar_historical_memory')
    op.drop_table('avatar_historical_memory')

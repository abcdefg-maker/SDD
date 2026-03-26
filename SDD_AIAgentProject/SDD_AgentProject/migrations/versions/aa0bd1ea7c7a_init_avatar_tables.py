"""init avatar tables

Revision ID: aa0bd1ea7c7a
Revises:
Create Date: 2026-02-05 12:18:31.315139

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'aa0bd1ea7c7a'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('avatar_chat_history',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('task_id', sa.String(length=64), nullable=False, comment='分身ID'),
    sa.Column('session_id', sa.String(length=64), nullable=False, comment='会话ID'),
    sa.Column('role', sa.Enum('user', 'assistant', 'system', name='chat_role'), nullable=False, comment='消息角色'),
    sa.Column('content', sa.Text(), nullable=False, comment='消息内容'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_created_at', 'avatar_chat_history', ['created_at'], unique=False)
    op.create_index('idx_task_session', 'avatar_chat_history', ['task_id', 'session_id'], unique=False)

    op.create_table('avatar_memory',
    sa.Column('memory_id', sa.String(length=32), nullable=False, comment='记忆ID'),
    sa.Column('task_id', sa.String(length=64), nullable=False, comment='分身ID'),
    sa.Column('memory', sa.String(length=1024), nullable=False, comment='记忆内容'),
    sa.Column('memory_type', sa.String(length=32), nullable=False, comment='记忆类型: fact/preference/experience/reflection'),
    sa.Column('importance', sa.Integer(), nullable=False, comment='重要性 1-5'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.PrimaryKeyConstraint('memory_id')
    )
    op.create_index('idx_memory_type', 'avatar_memory', ['memory_type'], unique=False)
    op.create_index('idx_task_id', 'avatar_memory', ['task_id'], unique=False)

    op.create_table('avatar_profile',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('task_id', sa.String(length=64), nullable=False, comment='业务唯一标识'),
    sa.Column('version', sa.String(length=16), nullable=False, comment='版本号'),
    sa.Column('name', sa.String(length=64), nullable=True, comment='姓名'),
    sa.Column('gender', sa.String(length=8), nullable=True, comment='性别'),
    sa.Column('birthdate', sa.Date(), nullable=True, comment='出生日期'),
    sa.Column('country', sa.String(length=8), nullable=True, comment='国家'),
    sa.Column('address', sa.String(length=128), nullable=True, comment='地址'),
    sa.Column('language', sa.String(length=64), nullable=True, comment='语言'),
    sa.Column('education', sa.String(length=64), nullable=True, comment='教育背景'),
    sa.Column('occupation', sa.String(length=128), nullable=True, comment='职业'),
    sa.Column('big_five', sa.JSON(), nullable=True, comment='大五人格 {O/C/E/A/N: {score, desc}}'),
    sa.Column('schwartz_values', sa.JSON(), nullable=True, comment='Schwartz价值观'),
    sa.Column('core_values', sa.Text(), nullable=True, comment='核心价值观'),
    sa.Column('interests', sa.Text(), nullable=True, comment='兴趣爱好'),
    sa.Column('description', sa.Text(), nullable=True, comment='用户输入的描述'),
    sa.Column('status', sa.Enum('pending', 'generating', 'completed', 'failed', name='profile_status'), nullable=False, comment='状态'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.Column('updated_at', sa.DateTime(), nullable=False, comment='更新时间'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('task_id')
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('avatar_profile')
    op.drop_index('idx_task_id', table_name='avatar_memory')
    op.drop_index('idx_memory_type', table_name='avatar_memory')
    op.drop_table('avatar_memory')
    op.drop_index('idx_task_session', table_name='avatar_chat_history')
    op.drop_index('idx_created_at', table_name='avatar_chat_history')
    op.drop_table('avatar_chat_history')

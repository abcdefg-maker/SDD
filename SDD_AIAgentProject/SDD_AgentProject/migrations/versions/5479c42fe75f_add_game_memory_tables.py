"""add game memory tables

Revision ID: 5479c42fe75f
Revises: bc31f3541bab
Create Date: 2026-03-17 15:24:38.021905

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '5479c42fe75f'
down_revision: Union[str, Sequence[str], None] = 'bc31f3541bab'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('game_event_log',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('user_id', sa.String(length=64), nullable=False, comment='用户ID'),
    sa.Column('game_id', sa.String(length=64), nullable=False, comment='游戏ID'),
    sa.Column('game_type', sa.String(length=50), nullable=False, comment='游戏类型'),
    sa.Column('game_session_id', sa.String(length=64), nullable=False, comment='游戏局session ID'),
    sa.Column('event_type', sa.String(length=50), nullable=False, comment='事件类型'),
    sa.Column('event_data', sa.JSON(), nullable=True, comment='事件详细数据'),
    sa.Column('is_distilled', sa.Boolean(), nullable=False, comment='是否已蒸馏'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_game_event_user_game_distilled', 'game_event_log', ['user_id', 'game_id', 'is_distilled'], unique=False)
    op.create_table('game_historical_memory',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('user_id', sa.String(length=64), nullable=False, comment='用户ID'),
    sa.Column('game_id', sa.String(length=64), nullable=False, comment='游戏ID'),
    sa.Column('game_type', sa.String(length=50), nullable=False, comment='游戏类型'),
    sa.Column('memory', sa.Text(), nullable=False, comment='蒸馏后的记忆内容'),
    sa.Column('importance', sa.Integer(), nullable=False, comment='重要性 1-10'),
    sa.Column('is_reflected', sa.Boolean(), nullable=False, comment='是否已被反思处理'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_game_hist_user_game_reflected', 'game_historical_memory', ['user_id', 'game_id', 'is_reflected'], unique=False)
    op.create_table('game_long_term_memory',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('user_id', sa.String(length=64), nullable=False, comment='用户ID'),
    sa.Column('memory', sa.Text(), nullable=False, comment='跨游戏玩家画像记忆'),
    sa.Column('importance', sa.Integer(), nullable=False, comment='重要性 1-10'),
    sa.Column('repeat_count', sa.Integer(), nullable=False, comment='累计重复次数'),
    sa.Column('created_at', sa.DateTime(), nullable=False, comment='创建时间'),
    sa.Column('updated_at', sa.DateTime(), nullable=False, comment='最后更新时间'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_game_lt_user', 'game_long_term_memory', ['user_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('idx_game_lt_user', table_name='game_long_term_memory')
    op.drop_table('game_long_term_memory')
    op.drop_index('idx_game_hist_user_game_reflected', table_name='game_historical_memory')
    op.drop_table('game_historical_memory')
    op.drop_index('idx_game_event_user_game_distilled', table_name='game_event_log')
    op.drop_table('game_event_log')

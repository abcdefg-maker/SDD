"""backfill user_id and sessions from existing data

Revision ID: g2b3c4d5e6f7
Revises: f1a2b3c4d5e6
Create Date: 2026-03-04
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'g2b3c4d5e6f7'
down_revision = 'f1a2b3c4d5e6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. 回填 avatar_chat_history.user_id（从 avatar_creation 通过 role_id 关联）
    op.execute(
        """
        UPDATE avatar_chat_history h
        JOIN avatar_creation c ON h.role_id = c.role_id
        SET h.user_id = c.user_id
        WHERE h.user_id = ''
        """
    )

    # 2. 从 avatar_chat_history 聚合填充 avatar_chat_session
    op.execute(
        """
        INSERT INTO avatar_chat_session (session_id, role_id, user_id, message_count, created_at, updated_at)
        SELECT
            h.session_id,
            h.role_id,
            COALESCE(c.user_id, ''),
            COUNT(*) AS message_count,
            MIN(h.created_at) AS created_at,
            MAX(h.created_at) AS updated_at
        FROM avatar_chat_history h
        LEFT JOIN avatar_creation c ON h.role_id = c.role_id
        GROUP BY h.session_id, h.role_id
        """
    )


def downgrade() -> None:
    # 清空回填数据
    op.execute("DELETE FROM avatar_chat_session")
    op.execute("UPDATE avatar_chat_history SET user_id = ''")

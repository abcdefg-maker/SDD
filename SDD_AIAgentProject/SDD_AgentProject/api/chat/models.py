"""
聊天相关模型（聊天历史 + 会话管理）
"""
from datetime import datetime

from sqlalchemy import String, Text, DateTime, Enum, Integer, Boolean, Index
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class AvatarChatHistory(Base):
    """聊天历史表"""
    __tablename__ = "avatar_chat_history"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="角色ID")
    session_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="会话ID")
    role: Mapped[str] = mapped_column(
        Enum("user", "assistant", "system", name="chat_role"),
        nullable=False,
        comment="消息角色"
    )
    content: Mapped[str] = mapped_column(Text, nullable=False, comment="消息内容")
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, default="", comment="用户ID")
    is_distilled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, comment="是否已蒸馏")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")

    __table_args__ = (
        Index("idx_role_session", "role_id", "session_id"),
        Index("idx_created_at", "created_at"),
        Index("idx_chat_user_id", "user_id"),
        Index("idx_role_session_distilled", "role_id", "session_id", "is_distilled"),
    )

    def to_dict(self) -> dict:
        """转换为字典"""
        return {
            "id": self.id,
            "role_id": self.role_id,
            "session_id": self.session_id,
            "role": self.role,
            "content": self.content,
            "user_id": self.user_id,
            "is_distilled": self.is_distilled,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AvatarChatSession(Base):
    """聊天会话表"""
    __tablename__ = "avatar_chat_session"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, comment="会话ID")
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="角色ID")
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    message_count: Mapped[int] = mapped_column(Integer, default=0, comment="消息计数")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=datetime.now, comment="最后活跃时间"
    )

    __table_args__ = (
        Index("idx_session_role_id", "role_id"),
        Index("idx_session_user_id", "user_id"),
        Index("idx_session_updated_at", "updated_at"),
    )

    def to_dict(self) -> dict:
        """转换为字典"""
        return {
            "session_id": self.session_id,
            "role_id": self.role_id,
            "user_id": self.user_id,
            "message_count": self.message_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

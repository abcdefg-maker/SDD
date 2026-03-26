"""
记忆相关模型（历史记忆 + 长期记忆）
"""
from datetime import datetime

from sqlalchemy import String, Text, DateTime, Integer, Boolean, Index, func
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class AvatarHistoricalMemory(Base):
    """历史记忆表（中期记忆）— 从聊天记录蒸馏而来，跨 session，per role_id + user_id"""
    __tablename__ = "avatar_historical_memory"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="分身ID")
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    memory: Mapped[str] = mapped_column(Text, nullable=False, comment="记忆内容")
    importance: Mapped[int] = mapped_column(Integer, default=5, nullable=False, comment="重要性 1-10")
    repeat_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False, comment="重复次数")
    is_reflected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, comment="是否已反思晋升")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")

    __table_args__ = (
        Index("idx_historical_role_user_reflected", "role_id", "user_id", "is_reflected"),
    )

    def to_dict(self) -> dict:
        """转换为字典"""
        return {
            "id": self.id,
            "role_id": self.role_id,
            "user_id": self.user_id,
            "memory": self.memory,
            "importance": self.importance,
            "repeat_count": self.repeat_count,
            "is_reflected": self.is_reflected,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AvatarLongTermMemory(Base):
    """长期记忆表 — 每日反思从历史记忆晋升而来，per role_id + user_id"""
    __tablename__ = "avatar_long_term_memory"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="分身ID")
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    memory: Mapped[str] = mapped_column(Text, nullable=False, comment="记忆内容")
    importance: Mapped[int] = mapped_column(Integer, default=5, nullable=False, comment="重要性 1-10")
    repeat_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False, comment="重复次数")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=func.now(), comment="最后更新时间"
    )

    __table_args__ = (
        Index("idx_long_term_role_user", "role_id", "user_id"),
    )

    def to_dict(self) -> dict:
        """转换为字典"""
        return {
            "id": self.id,
            "role_id": self.role_id,
            "user_id": self.user_id,
            "memory": self.memory,
            "importance": self.importance,
            "repeat_count": self.repeat_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

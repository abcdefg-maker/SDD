"""
游戏记忆模型
定义 GameEventLog, GameHistoricalMemory, GameLongTermMemory 三个 ORM 模型
"""
from datetime import datetime

from sqlalchemy import String, Text, DateTime, Integer, Boolean, Index, JSON, func
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class GameEventLog(Base):
    """游戏事件日志表（短期记忆）-- user_id + game_id"""
    __tablename__ = "game_event_log"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    game_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="游戏ID")
    game_type: Mapped[str] = mapped_column(String(50), nullable=False, comment="游戏类型")
    game_session_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="游戏局session ID")
    event_type: Mapped[str] = mapped_column(String(50), nullable=False, comment="事件类型")
    event_data: Mapped[dict] = mapped_column(JSON, nullable=True, comment="事件详细数据")
    is_distilled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, comment="是否已蒸馏")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")

    __table_args__ = (
        Index("idx_game_event_user_game_distilled", "user_id", "game_id", "is_distilled"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "game_id": self.game_id,
            "game_type": self.game_type,
            "game_session_id": self.game_session_id,
            "event_type": self.event_type,
            "event_data": self.event_data,
            "is_distilled": self.is_distilled,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class GameHistoricalMemory(Base):
    """游戏历史记忆表（中期记忆）-- user_id + game_id"""
    __tablename__ = "game_historical_memory"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    game_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="游戏ID")
    game_type: Mapped[str] = mapped_column(String(50), nullable=False, comment="游戏类型")
    memory: Mapped[str] = mapped_column(Text, nullable=False, comment="蒸馏后的记忆内容")
    importance: Mapped[int] = mapped_column(Integer, default=5, nullable=False, comment="重要性 1-10")
    is_reflected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, comment="是否已被反思处理")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")

    __table_args__ = (
        Index("idx_game_hist_user_game_reflected", "user_id", "game_id", "is_reflected"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "game_id": self.game_id,
            "game_type": self.game_type,
            "memory": self.memory,
            "importance": self.importance,
            "is_reflected": self.is_reflected,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class GameLongTermMemory(Base):
    """游戏长期记忆表 -- user_id（跨游戏）"""
    __tablename__ = "game_long_term_memory"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="用户ID")
    memory: Mapped[str] = mapped_column(Text, nullable=False, comment="跨游戏玩家画像记忆")
    importance: Mapped[int] = mapped_column(Integer, default=5, nullable=False, comment="重要性 1-10")
    repeat_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False, comment="累计重复次数")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=func.now(), comment="最后更新时间"
    )

    __table_args__ = (
        Index("idx_game_lt_user", "user_id"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "memory": self.memory,
            "importance": self.importance,
            "repeat_count": self.repeat_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

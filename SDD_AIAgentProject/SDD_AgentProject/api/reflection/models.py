"""
反思日志模型
"""
from datetime import datetime

from sqlalchemy import String, Text, DateTime, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class AvatarReflectionLog(Base):
    """反思日志表"""
    __tablename__ = "avatar_reflection_log"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="角色ID")
    session_id: Mapped[str] = mapped_column(String(64), nullable=False, comment="会话ID")
    trigger_type: Mapped[str] = mapped_column(
        String(16), nullable=False, comment="触发类型: auto/manual"
    )
    profile_updates: Mapped[dict | None] = mapped_column(JSON, comment="画像更新内容")
    new_memories: Mapped[list | None] = mapped_column(JSON, comment="新增记忆列表")
    status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="success", comment="状态: success/failed"
    )
    error_message: Mapped[str | None] = mapped_column(Text, comment="错误信息")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")

    __table_args__ = (
        Index("idx_reflection_role_id", "role_id"),
        Index("idx_reflection_created_at", "created_at"),
    )

    def to_dict(self) -> dict:
        """转换为字典"""
        return {
            "id": self.id,
            "role_id": self.role_id,
            "session_id": self.session_id,
            "trigger_type": self.trigger_type,
            "profile_updates": self.profile_updates,
            "new_memories": self.new_memories,
            "status": self.status,
            "error_message": self.error_message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

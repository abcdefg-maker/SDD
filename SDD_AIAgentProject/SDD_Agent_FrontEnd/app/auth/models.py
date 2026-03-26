"""
用户模型
"""
from datetime import datetime
from typing import Optional

from sqlalchemy import String, DateTime, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column

from models.base import Base


class User(Base):
    """用户表"""
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, comment="用户名")
    email: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, comment="邮箱")
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False, comment="密码哈希")
    avatar: Mapped[Optional[str]] = mapped_column(String(256), comment="用户头像 URL")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, comment="是否激活")
    token_version: Mapped[int] = mapped_column(Integer, default=0, comment="Token 版本号（用于失效旧 token）")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=datetime.now, comment="更新时间"
    )

    def to_dict(self) -> dict:
        """转换为字典（不含密码哈希）"""
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "avatar": self.avatar,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

"""
分身画像模型（拆分为 AvatarCreation + AvatarProfile）
"""
from datetime import datetime, date
from typing import Optional

from sqlalchemy import String, Text, Date, DateTime, JSON, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base


class AvatarCreation(Base):
    """角色创建记录表"""
    __tablename__ = "avatar_creation"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True, comment="用户 ID")
    role_id: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, comment="角色唯一标识（UUID）")
    version: Mapped[str] = mapped_column(String(16), default="V1.0", comment="版本号")
    description: Mapped[Optional[str]] = mapped_column(Text, comment="用户输入的描述")
    status: Mapped[str] = mapped_column(
        String(16),
        default="pending",
        comment="状态: pending/generating/completed/failed/deleted"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=datetime.now, comment="更新时间"
    )

    # 1:1 关联画像详情
    profile: Mapped[Optional["AvatarProfile"]] = relationship(
        back_populates="creation", lazy="joined", uselist=False
    )

    def to_dict(self) -> dict:
        """转换为字典（合并 profile 数据，保持返回格式兼容）"""
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "role_id": self.role_id,
            "version": self.version,
            "description": self.description,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if self.profile:
            data.update(self.profile.to_dict())
        else:
            # 画像未生成时填充 None
            for key in [
                "name", "gender", "birthdate", "country", "address", "language",
                "education", "occupation", "big_five", "schwartz_values",
                "core_values", "interests", "speaking_style", "catchphrases",
                "example_dialogues", "avatar_url",
            ]:
                data[key] = None
        return data


class AvatarProfile(Base):
    """分身画像详情表"""
    __tablename__ = "avatar_profile"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    role_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("avatar_creation.role_id"),
        nullable=False,
        unique=True,
        comment="角色唯一标识（关联 avatar_creation）"
    )

    # L1: 基础身份
    name: Mapped[Optional[str]] = mapped_column(String(64), comment="姓名")
    gender: Mapped[Optional[str]] = mapped_column(String(8), comment="性别")
    birthdate: Mapped[Optional[date]] = mapped_column(Date, comment="出生日期")
    country: Mapped[Optional[str]] = mapped_column(String(8), comment="国家")
    address: Mapped[Optional[str]] = mapped_column(String(128), comment="地址")
    language: Mapped[Optional[str]] = mapped_column(String(64), comment="语言")
    education: Mapped[Optional[str]] = mapped_column(String(64), comment="教育背景")
    occupation: Mapped[Optional[str]] = mapped_column(String(128), comment="职业")

    # L2: 人格特质
    big_five: Mapped[Optional[dict]] = mapped_column(JSON, comment="大五人格 {O/C/E/A/N: {score, desc}}")
    schwartz_values: Mapped[Optional[dict]] = mapped_column(JSON, comment="Schwartz价值观")
    core_values: Mapped[Optional[str]] = mapped_column(Text, comment="核心价值观")
    interests: Mapped[Optional[str]] = mapped_column(Text, comment="兴趣爱好")

    # L3: 语言风格
    speaking_style: Mapped[Optional[str]] = mapped_column(Text, comment="说话风格描述")
    catchphrases: Mapped[Optional[str]] = mapped_column(Text, comment="口头禅（逗号分隔）")
    example_dialogues: Mapped[Optional[list]] = mapped_column(JSON, comment="对话示例 [{user, assistant}, ...]")

    # 头像
    avatar_url: Mapped[Optional[str]] = mapped_column(String(256), comment="头像 URL 相对路径")

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.now, onupdate=datetime.now, comment="更新时间"
    )

    # 反向关联
    creation: Mapped["AvatarCreation"] = relationship(back_populates="profile", lazy="joined")

    def to_dict(self) -> dict:
        """转换为字典（仅画像字段，不含 creation 字段）"""
        return {
            "name": self.name,
            "gender": self.gender,
            "birthdate": self.birthdate.isoformat() if self.birthdate else None,
            "country": self.country,
            "address": self.address,
            "language": self.language,
            "education": self.education,
            "occupation": self.occupation,
            "big_five": self.big_five,
            "schwartz_values": self.schwartz_values,
            "core_values": self.core_values,
            "interests": self.interests,
            "speaking_style": self.speaking_style,
            "catchphrases": self.catchphrases,
            "example_dialogues": self.example_dialogues,
            "avatar_url": self.avatar_url,
        }

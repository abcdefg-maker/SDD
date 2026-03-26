"""
跨模块共享的画像业务逻辑：get_avatar, update_avatar_profile
"""
import arrow
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from api.avatar.models import AvatarCreation, AvatarProfile

# 允许通过 update_avatar_profile 更新的画像字段白名单
PROFILE_UPDATABLE_FIELDS = {
    "name", "gender", "birthdate", "country", "address", "language",
    "education", "occupation", "big_five", "schwartz_values",
    "core_values", "interests", "speaking_style", "catchphrases",
    "example_dialogues", "avatar_url",
}

# 允许更新的 creation 字段白名单
CREATION_UPDATABLE_FIELDS = {
    "description", "status",
}

# 合并白名单（对外兼容）
UPDATABLE_FIELDS = PROFILE_UPDATABLE_FIELDS | CREATION_UPDATABLE_FIELDS


async def get_avatar(session: AsyncSession, role_id: str) -> dict | None:
    """
    获取分身画像（合并 creation + profile）

    Args:
        session: 数据库会话
        role_id: 角色唯一标识

    Returns:
        画像信息（合并两表字典），不存在返回 None
    """
    result = await session.execute(
        select(AvatarCreation).where(AvatarCreation.role_id == role_id)
    )
    creation = result.scalar_one_or_none()
    return creation.to_dict() if creation else None


async def update_avatar_profile(session: AsyncSession, role_id: str, updates: dict) -> bool:
    """
    更新分身画像（用于反思后的增量更新）

    画像字段更新 AvatarProfile，creation 字段更新 AvatarCreation。

    Args:
        session: 数据库会话
        role_id: 角色唯一标识
        updates: 要更新的字段

    Returns:
        是否成功
    """
    profile_updates = {k: v for k, v in updates.items() if k in PROFILE_UPDATABLE_FIELDS}
    creation_updates = {k: v for k, v in updates.items() if k in CREATION_UPDATABLE_FIELDS}

    now = arrow.now().datetime
    updated = False

    # 更新 AvatarProfile
    if profile_updates:
        profile_updates["updated_at"] = now
        # 先查 profile 是否存在
        result = await session.execute(
            select(AvatarProfile).where(AvatarProfile.role_id == role_id)
        )
        profile = result.scalar_one_or_none()
        if profile:
            result = await session.execute(
                update(AvatarProfile)
                .where(AvatarProfile.role_id == role_id)
                .values(**profile_updates)
            )
            updated = result.rowcount > 0
        else:
            # profile 不存在时创建
            profile_updates["role_id"] = role_id
            session.add(AvatarProfile(**profile_updates))
            updated = True

    # 更新 AvatarCreation
    if creation_updates:
        creation_updates["updated_at"] = now
        result = await session.execute(
            update(AvatarCreation)
            .where(AvatarCreation.role_id == role_id)
            .values(**creation_updates)
        )
        if result.rowcount > 0:
            updated = True

    # 如果只有不在白名单的字段，检查 creation 是否存在
    if not profile_updates and not creation_updates:
        result = await session.execute(
            select(AvatarCreation).where(AvatarCreation.role_id == role_id)
        )
        return result.scalar_one_or_none() is not None

    await session.commit()
    return updated

"""
认证服务：注册、登录、获取用户信息、修改资料、修改密码
"""
from sqlalchemy import select, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession

from .utils import hash_password, verify_password, create_access_token
from .models import User


async def register_user(
    session: AsyncSession,
    username: str,
    email: str,
    password: str,
) -> dict:
    """注册新用户，返回 {user, token}"""
    # 检查用户名重复
    result = await session.execute(select(User).where(User.username == username))
    if result.scalar_one_or_none():
        raise ValueError("用户名已存在")

    # 检查邮箱重复
    result = await session.execute(select(User).where(User.email == email))
    if result.scalar_one_or_none():
        raise ValueError("邮箱已被注册")

    # 创建用户
    user = User(
        username=username,
        email=email,
        password_hash=hash_password(password),
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)

    # 签发 token
    token = create_access_token({"sub": str(user.id), "ver": user.token_version})

    return {"user": user.to_dict(), "token": token}


async def login_user(
    session: AsyncSession,
    username: str,
    password: str,
) -> dict:
    """登录（支持用户名或邮箱），返回 {user, token}"""
    result = await session.execute(
        select(User).where(or_(User.username == username, User.email == username))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("用户不存在")

    if not verify_password(password, user.password_hash):
        raise ValueError("密码错误")

    if not user.is_active:
        raise ValueError("用户已被禁用")

    token = create_access_token({"sub": str(user.id), "ver": user.token_version})

    return {"user": user.to_dict(), "token": token}


async def get_user_info(session: AsyncSession, user_id: int) -> dict | None:
    """获取用户信息"""
    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        return None
    return user.to_dict()


async def update_user_avatar(session: AsyncSession, user_id: int, avatar_url: str) -> dict:
    """更新用户头像，返回更新后的用户信息"""
    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("用户不存在")

    user.avatar = avatar_url
    await session.commit()
    await session.refresh(user)
    return user.to_dict()


async def update_user_profile(
    session: AsyncSession,
    user_id: int,
    username: str | None = None,
    email: str | None = None,
) -> dict:
    """更新用户资料（用户名/邮箱），返回更新后的用户信息"""
    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("用户不存在")

    if username is not None:
        dup = await session.execute(
            select(User).where(and_(User.username == username, User.id != user_id))
        )
        if dup.scalar_one_or_none():
            raise ValueError("用户名已存在")
        user.username = username

    if email is not None:
        dup = await session.execute(
            select(User).where(and_(User.email == email, User.id != user_id))
        )
        if dup.scalar_one_or_none():
            raise ValueError("邮箱已被注册")
        user.email = email

    await session.commit()
    await session.refresh(user)
    return user.to_dict()


async def change_password(
    session: AsyncSession,
    user_id: int,
    old_password: str,
    new_password: str,
) -> bool:
    """修改密码（需验证旧密码），成功后 token_version +1 使旧 token 失效"""
    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("用户不存在")

    if not verify_password(old_password, user.password_hash):
        raise ValueError("旧密码错误")

    user.password_hash = hash_password(new_password)
    user.token_version += 1
    await session.commit()
    return True


async def reset_password_by_email(
    session: AsyncSession,
    email: str,
    new_password: str,
) -> bool:
    """通过邮箱重置密码，成功后 token_version +1 使旧 token 失效"""
    result = await session.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("该邮箱未注册")

    user.password_hash = hash_password(new_password)
    user.token_version += 1
    await session.commit()
    return True

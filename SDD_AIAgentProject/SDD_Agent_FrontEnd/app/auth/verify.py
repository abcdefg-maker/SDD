import os
import time

from fastapi import HTTPException, Depends
from fastapi.security import APIKeyHeader
from sqlalchemy import select

from .utils import decode_access_token
from models.base import AsyncSessionLocal
from .models import User

# 开发模式：跳过鉴权（默认开启，服务器部署时设置 DEV_MODE=false）
DEV_MODE = os.getenv("DEV_MODE", "true").lower() == "true"

# 预留用户白名单（永不过期，无需远程验证）
RESERVED_TOKENS = {
    "Bearer reserved-lijianli-ai-front-a1b2c3d4e5f6": {
        "userId": 10001,
        "userName": "lijianli_ai_front"
    },
}

# Swagger UI 安全配置
api_key_header = APIKeyHeader(
    name="Authorization",
    description="用户认证 Token，格式: Bearer {token}",
    auto_error=not DEV_MODE
)

# Token 缓存配置
_token_cache: dict[str, dict] = {}  # {token: {"data": user_info, "expire": timestamp}}
TOKEN_CACHE_TTL = 300  # 缓存5分钟


async def verify_token(token: str | None = Depends(api_key_header)) -> dict:
    """
    验证 Token 是否有效（本地 JWT 解码 + 查库）

    Returns:
        验证成功返回 {"userId": xx, "userName": "xx"}，失败抛出 HTTPException
    """
    # 开发模式：跳过鉴权，返回测试用户
    if DEV_MODE:
        return {"userId": 8888, "userName": "dev_user"}

    # 白名单检查
    if token in RESERVED_TOKENS:
        return RESERVED_TOKENS[token]

    now = time.time()

    # 检查缓存
    if token in _token_cache:
        cached = _token_cache[token]
        if now < cached["expire"]:
            return cached["data"]
        else:
            del _token_cache[token]

    # 本地 JWT 解码
    raw_token = token
    if raw_token and raw_token.startswith("Bearer "):
        raw_token = raw_token[7:]

    try:
        payload = decode_access_token(raw_token)
    except Exception:
        raise HTTPException(status_code=401, detail="Token 验证失败")

    user_id = payload.get("sub")
    token_ver = payload.get("ver", 0)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Token 验证失败")

    # 查库验证用户
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.id == int(user_id)))
        user = result.scalar_one_or_none()

    if not user or not user.is_active or user.token_version != token_ver:
        raise HTTPException(status_code=401, detail="Token 验证失败")

    user_info = {"userId": user.id, "userName": user.username}

    # 存入缓存
    _token_cache[token] = {
        "data": user_info,
        "expire": now + TOKEN_CACHE_TTL
    }

    return user_info

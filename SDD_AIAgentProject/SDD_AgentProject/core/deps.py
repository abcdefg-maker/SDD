"""
FastAPI 依赖注入：认证 + 权限校验
通过 HTTP 调用 Airvana /auth/me 验证 token
"""
import time
from dataclasses import dataclass

import httpx
from fastapi import Depends, HTTPException, Path, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from config.settings import AIRVANA_BASE_URL
from core.database import get_db_session

bearer_scheme = HTTPBearer()

# Token 缓存配置
_token_cache: dict[str, dict] = {}  # {token: {"data": UserInfo, "expire": timestamp}}
TOKEN_CACHE_TTL = 300  # 缓存 5 分钟

# 异步 HTTP 客户端（复用连接）
_http_client: httpx.AsyncClient | None = None


@dataclass
class UserInfo:
    """轻量级用户信息（不依赖 ORM 模型）"""
    id: int
    username: str
    email: str


def _get_http_client() -> httpx.AsyncClient:
    """获取或创建 HTTP 客户端"""
    global _http_client
    if _http_client is None:
        _http_client = httpx.AsyncClient(timeout=5.0)
    return _http_client


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> UserInfo:
    """验证 Bearer token → 调用 Airvana /auth/me → 返回 UserInfo"""
    token = credentials.credentials
    now = time.time()

    # 1. 检查缓存
    if token in _token_cache:
        cached = _token_cache[token]
        if now < cached["expire"]:
            return cached["data"]
        else:
            del _token_cache[token]

    # 2. 调用 Airvana 认证服务
    try:
        client = _get_http_client()
        response = await client.get(
            f"{AIRVANA_BASE_URL}/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="认证服务不可用",
        )

    if response.status_code != 200:
        # 转发 Airvana 返回的具体错误信息
        try:
            detail = response.json().get("detail", "认证失败")
        except Exception:
            detail = "认证失败"
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
        )

    # 3. 解析响应
    result = response.json()
    user_data = result.get("user", {})
    user_info = UserInfo(
        id=user_data.get("id"),
        username=user_data.get("username", ""),
        email=user_data.get("email", ""),
    )

    # 4. 存入缓存
    _token_cache[token] = {
        "data": user_info,
        "expire": now + TOKEN_CACHE_TTL,
    }

    return user_info


async def check_role_owner(session: AsyncSession, role_id: str, user_id: str) -> None:
    """校验 role_id 归属于 user_id，不匹配抛 403"""
    from core.services.avatar import get_avatar

    avatar = await get_avatar(session, role_id)
    if not avatar:
        raise HTTPException(status_code=404, detail="分身不存在")
    if str(avatar.get("user_id", "")) != str(user_id):
        raise HTTPException(status_code=403, detail="无权操作此分身")


async def verify_role_owner(
    role_id: str = Path(...),
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> tuple[str, UserInfo, AsyncSession]:
    """
    FastAPI 依赖：校验路径参数 role_id 归属当前用户。
    返回 (role_id, current_user, session) 三元组。
    """
    await check_role_owner(session, role_id, current_user.id)
    return role_id, current_user, session

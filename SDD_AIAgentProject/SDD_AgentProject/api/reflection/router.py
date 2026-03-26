"""
反思路由 — 调试端点（手动触发每日反思）
"""
from fastapi import APIRouter, Depends

from core.deps import get_current_user, UserInfo
from api.reflection import service as reflection_service

router = APIRouter(prefix="/avatar", tags=["Reflection"])


@router.post("/reflect")
async def trigger_daily_reflection(
    current_user: UserInfo = Depends(get_current_user),
):
    """
    手动触发每日反思（调试用）

    触发 run_daily_reflection()，处理所有有未反思历史记忆的 (role_id, user_id) 组合。
    需要登录认证。
    """
    await reflection_service.run_daily_reflection()
    return {"status": "ok", "message": "每日反思已执行完成"}

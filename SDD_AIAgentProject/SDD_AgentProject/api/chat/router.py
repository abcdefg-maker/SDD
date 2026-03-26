"""
聊天路由（3 个端点）
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.deps import get_current_user, UserInfo, check_role_owner, verify_role_owner
from api.chat.schemas import ChatRequest
from api.chat import service as chat_service

router = APIRouter(prefix="/avatar", tags=["Chat"])


@router.post("/chat")
async def chat(
    request: ChatRequest,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    流式聊天（需登录 + 归属校验）

    - **role_id**: 角色 ID
    - **session_id**: 会话 ID
    - **message**: 用户消息

    返回 SSE 流式响应
    """
    await check_role_owner(session, request.role_id, current_user.id)

    user_id = str(current_user.id)

    async def generate():
        async for chunk in chat_service.chat_stream(
            session, request.role_id, request.session_id, request.message,
            user_id=user_id,
        ):
            yield f"data:{chunk}\n\n"
        yield "data:[DONE]\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


@router.get("/chat/sessions/{role_id}")
async def get_chat_sessions(
    owner: tuple = Depends(verify_role_owner),
):
    """
    获取聊天会话列表（需登录 + 归属校验）

    - **role_id**: 角色 ID
    """
    role_id, current_user, session = owner
    sessions = await chat_service.get_session_list(session, role_id)
    return {"sessions": sessions}


@router.get("/chat/history/{role_id}/{session_id}")
async def get_chat_history(
    session_id: str,
    limit: int = 50,
    owner: tuple = Depends(verify_role_owner),
):
    """
    获取聊天历史（需登录 + 归属校验）

    - **role_id**: 角色 ID
    - **session_id**: 会话 ID
    - **limit**: 返回数量限制
    """
    role_id, current_user, session = owner
    history = await chat_service.get_chat_history(
        session, role_id, session_id, limit
    )
    return {"history": history}

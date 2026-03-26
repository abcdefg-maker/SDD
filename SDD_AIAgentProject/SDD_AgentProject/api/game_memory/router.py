"""
游戏记忆 Router — 7 个 API 端点
事件上报、各层记忆查询、三层全量、手动蒸馏/反思
"""
import logging

from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.deps import get_current_user, UserInfo
from api.game_memory.schemas import (
    GameEventRequest,
    GameEventResponse,
    DistillRequest,
    ReflectRequest,
)
from api.game_memory import service as game_memory_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/avatar", tags=["game-memory"])


@router.post("/game-event")
async def post_game_event(
    request: GameEventRequest,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    接收游戏事件（支持批量）

    - **events**: 事件列表，每条包含 game_id, game_type, game_session_id, event_type, event_data
    """
    user_id = str(current_user.id)
    events_data = [ev.model_dump() for ev in request.events]

    event_ids = await game_memory_service.save_game_events(
        session, user_id, events_data
    )

    return {"event_ids": event_ids, "message": "success"}


@router.get("/game-memory/events/{game_id}")
async def get_game_events(
    game_id: str,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """查看原始事件（按 game_id + user_id）"""
    user_id = str(current_user.id)
    events = await game_memory_service.get_game_events(session, user_id, game_id)
    return {"events": events, "total": len(events)}


@router.get("/game-memory/historical/{game_id}")
async def get_game_historical(
    game_id: str,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """查看中期记忆（按 game_id + user_id）"""
    user_id = str(current_user.id)
    memories = await game_memory_service.get_game_historical_memories(
        session, user_id, game_id
    )
    return {"memories": memories, "total": len(memories)}


@router.get("/game-memory/long-term")
async def get_game_long_term(
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """查看长期记忆（跨游戏，按 user_id）"""
    user_id = str(current_user.id)
    memories = await game_memory_service.get_game_long_term_memories(
        session, user_id
    )
    return {"memories": memories, "total": len(memories)}


@router.get("/game-memory/all")
async def get_all_game_memory(
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """三层全量展示（事件 + 中期记忆 + 长期记忆）"""
    user_id = str(current_user.id)
    result = await game_memory_service.get_all_game_memory(session, user_id)
    return result


@router.post("/game-memory/distill")
async def distill_game_events(
    request: DistillRequest,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """手动触发蒸馏（调试接口）"""
    user_id = request.user_id or str(current_user.id)
    await game_memory_service.distill_game_events(session, user_id, request.game_id)
    return {"message": "蒸馏完成", "user_id": user_id, "game_id": request.game_id}


@router.post("/game-memory/reflect")
async def reflect_game_memory(
    current_user: UserInfo = Depends(get_current_user),
):
    """手动触发反思（调试接口）"""
    await game_memory_service.reflect_game_memory()
    return {"message": "反思完成"}

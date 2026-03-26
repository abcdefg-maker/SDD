"""
游戏记忆 Schemas
事件上报/记忆查询请求响应模型
"""
from typing import List, Optional, Any

from pydantic import BaseModel


# ===== 事件上报 =====


class GameEventItem(BaseModel):
    """单条游戏事件"""
    game_id: str
    game_type: str
    game_session_id: str
    event_type: str
    event_data: dict = {}


class GameEventRequest(BaseModel):
    """事件上报请求（支持批量）"""
    events: List[GameEventItem]


class GameEventResponse(BaseModel):
    """事件上报响应"""
    event_ids: List[int]
    message: str = "success"


# ===== 记忆查询响应 =====


class GameEventDict(BaseModel):
    """事件记录"""
    id: int
    user_id: str
    game_id: str
    game_type: str
    game_session_id: str
    event_type: str
    event_data: Optional[dict] = None
    is_distilled: bool
    created_at: Optional[str] = None


class GameEventsResponse(BaseModel):
    """事件列表响应"""
    events: List[dict]
    total: int = 0


class GameHistoricalMemoryDict(BaseModel):
    """中期记忆记录"""
    id: int
    user_id: str
    game_id: str
    game_type: str
    memory: str
    importance: int
    is_reflected: bool
    created_at: Optional[str] = None


class GameHistoricalMemoriesResponse(BaseModel):
    """中期记忆列表响应"""
    memories: List[dict]
    total: int = 0


class GameLongTermMemoryDict(BaseModel):
    """长期记忆记录"""
    id: int
    user_id: str
    memory: str
    importance: int
    repeat_count: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class GameLongTermMemoriesResponse(BaseModel):
    """长期记忆列表响应"""
    memories: List[dict]
    total: int = 0


# ===== 三层全量查询响应 =====


class AllGameMemoryResponse(BaseModel):
    """三层全量查询响应"""
    events: List[dict]
    historical_memories: List[dict]
    long_term_memories: List[dict]


# ===== 蒸馏/反思触发请求 =====


class DistillRequest(BaseModel):
    """手动触发蒸馏请求"""
    game_id: str
    user_id: Optional[str] = None


class ReflectRequest(BaseModel):
    """手动触发反思请求"""
    user_id: Optional[str] = None

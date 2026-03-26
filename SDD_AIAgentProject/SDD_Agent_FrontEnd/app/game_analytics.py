"""
游戏数据分析模块
提供事件上报、概要统计、关卡通过率查询接口
"""
import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.auth import verify_token
from layers.mysql_manage import db

router = APIRouter(prefix="/game-analytics", tags=["GameAnalytics"])


# ============== Schemas ==============

class AnalyticsEvent(BaseModel):
    """单个分析事件"""
    event_type: str = Field(..., description="事件类型（如 level_complete）")
    event_data: Optional[dict] = Field(None, description="事件附加数据")
    client_timestamp: int = Field(..., description="客户端时间戳（毫秒）")


class EventBatchRequest(BaseModel):
    """批量上报事件请求"""
    game_id: str = Field(..., description="游戏标识")
    session_id: str = Field(..., description="会话 ID（UUID）")
    events: list[AnalyticsEvent] = Field(..., description="事件列表")


class EventBatchResponse(BaseModel):
    """批量上报事件响应"""
    message: str = Field(..., description="状态消息")
    received: int = Field(..., description="接收事件数")


class GameSummaryResponse(BaseModel):
    """游戏分析概要"""
    game_id: str
    total_sessions: int = Field(0, description="总会话数")
    total_events: int = Field(0, description="总事件数")
    avg_play_time: Optional[float] = Field(None, description="平均游戏时长（秒）")
    max_level_reached: Optional[int] = Field(None, description="最高到达关卡")


class LevelStatsItem(BaseModel):
    """单关卡统计"""
    level_id: str
    start_count: int = Field(0, description="进入次数")
    complete_count: int = Field(0, description="完成次数")
    fail_count: int = Field(0, description="失败次数")
    pass_rate: float = Field(0.0, description="通过率")
    avg_time: Optional[float] = Field(None, description="平均用时（秒）")


class LevelStatsResponse(BaseModel):
    """关卡统计响应"""
    game_id: str
    levels: list[LevelStatsItem]


# ============== Repository ==============

def insert_events(game_id: str, user_id: Optional[int], session_id: str, events: list[AnalyticsEvent]) -> int:
    """
    批量插入分析事件

    Returns:
        插入的事件数
    """
    if not events:
        return 0

    sql = """
        INSERT INTO game_analytics_event (game_id, user_id, session_id, event_type, event_data, client_timestamp)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    count = 0
    for event in events:
        event_data_json = json.dumps(event.event_data, ensure_ascii=False) if event.event_data else None
        db.execute(sql, (game_id, user_id, session_id, event.event_type, event_data_json, event.client_timestamp))
        count += 1
    return count


def get_game_summary(game_id: str) -> dict:
    """获取游戏分析概要"""
    # 总会话数和事件数
    sql_counts = """
        SELECT
            COUNT(DISTINCT session_id) AS total_sessions,
            COUNT(*) AS total_events
        FROM game_analytics_event
        WHERE game_id = %s
    """
    counts = db.query(sql_counts, (game_id,))
    result = counts[0] if counts else {"total_sessions": 0, "total_events": 0}

    # 平均游戏时长（基于 game_over 事件的 playTime 字段）
    sql_play_time = """
        SELECT AVG(JSON_EXTRACT(event_data, '$.playTime')) AS avg_play_time
        FROM game_analytics_event
        WHERE game_id = %s AND event_type = 'game_over' AND event_data IS NOT NULL
    """
    play_time = db.query(sql_play_time, (game_id,))
    avg_play_time = play_time[0].get("avg_play_time") if play_time else None

    # 最高到达关卡
    sql_max_level = """
        SELECT MAX(JSON_EXTRACT(event_data, '$.level')) AS max_level
        FROM game_analytics_event
        WHERE game_id = %s AND event_type = 'game_over' AND event_data IS NOT NULL
    """
    max_level = db.query(sql_max_level, (game_id,))
    max_level_reached = max_level[0].get("max_level") if max_level else None

    return {
        "game_id": game_id,
        "total_sessions": result.get("total_sessions", 0),
        "total_events": result.get("total_events", 0),
        "avg_play_time": float(avg_play_time) if avg_play_time else None,
        "max_level_reached": int(max_level_reached) if max_level_reached else None,
    }


def get_level_stats(game_id: str) -> list[dict]:
    """获取各关卡通过率统计"""
    sql = """
        SELECT
            JSON_UNQUOTE(JSON_EXTRACT(event_data, '$.levelId')) AS level_id,
            event_type,
            COUNT(*) AS cnt,
            AVG(JSON_EXTRACT(event_data, '$.timeSpent')) AS avg_time
        FROM game_analytics_event
        WHERE game_id = %s
          AND event_type IN ('level_start', 'level_complete', 'level_fail')
          AND event_data IS NOT NULL
        GROUP BY level_id, event_type
        ORDER BY level_id, event_type
    """
    rows = db.query(sql, (game_id,))

    # 按 level_id 聚合
    levels = {}
    for row in rows:
        lid = str(row.get("level_id", "unknown"))
        if lid not in levels:
            levels[lid] = {"level_id": lid, "start_count": 0, "complete_count": 0, "fail_count": 0, "avg_time": None}
        event_type = row.get("event_type")
        cnt = row.get("cnt", 0)
        avg_time = row.get("avg_time")
        if event_type == "level_start":
            levels[lid]["start_count"] = cnt
        elif event_type == "level_complete":
            levels[lid]["complete_count"] = cnt
            levels[lid]["avg_time"] = float(avg_time) if avg_time else None
        elif event_type == "level_fail":
            levels[lid]["fail_count"] = cnt

    # 计算通过率
    result = []
    for lid in sorted(levels.keys()):
        item = levels[lid]
        total_attempts = item["complete_count"] + item["fail_count"]
        item["pass_rate"] = round(item["complete_count"] / total_attempts, 4) if total_attempts > 0 else 0.0
        result.append(item)

    return result


# ============== Router ==============

@router.post("/events", summary="批量上报游戏事件", response_model=EventBatchResponse)
async def api_report_events(
    request: EventBatchRequest,
    user_info: dict = Depends(verify_token)
):
    """
    批量上报游戏分析事件（需要用户验证）

    - **game_id**: 游戏标识
    - **session_id**: 会话 UUID
    - **events**: 事件列表，每个事件包含 event_type、event_data、client_timestamp
    """
    user_id = user_info.get("userId")

    try:
        count = insert_events(
            game_id=request.game_id,
            user_id=user_id,
            session_id=request.session_id,
            events=request.events
        )
        return EventBatchResponse(message="上报成功", received=count)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"上报失败：{str(e)}")


@router.get("/summary", summary="游戏分析概要", response_model=GameSummaryResponse)
async def api_game_summary(
    game_id: str = Query(..., description="游戏标识"),
    user_info: dict = Depends(verify_token)
):
    """
    获取指定游戏的分析概要（会话数、平均时长、最高关卡等）
    """
    try:
        data = get_game_summary(game_id)
        return GameSummaryResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败：{str(e)}")


@router.get("/levels", summary="关卡通过率统计", response_model=LevelStatsResponse)
async def api_level_stats(
    game_id: str = Query(..., description="游戏标识"),
    user_info: dict = Depends(verify_token)
):
    """
    获取指定游戏各关卡的通过率统计
    """
    try:
        levels = get_level_stats(game_id)
        return LevelStatsResponse(
            game_id=game_id,
            levels=[LevelStatsItem(**item) for item in levels]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查询失败：{str(e)}")

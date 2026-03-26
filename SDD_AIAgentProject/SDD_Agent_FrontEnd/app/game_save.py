"""
游戏存档模块
提供游戏进度保存和加载接口
"""
import json
from typing import Optional, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth import verify_token
from layers.mysql_manage import db

router = APIRouter(prefix="/game-save", tags=["GameSave"])


# ============== Schemas ==============

class GameSaveRequest(BaseModel):
    """保存游戏进度请求"""
    game_type: str = Field("survivor", description="游戏类型", example="survivor")
    save_data: dict = Field(..., description="游戏存档数据")
    score: int = Field(0, description="当前分数", ge=0)
    max_level: int = Field(1, description="最高关卡", ge=1)


class GameSaveResponse(BaseModel):
    """保存游戏进度响应"""
    message: str = Field(..., description="状态消息")
    user_id: int = Field(..., description="用户 ID")
    game_type: str = Field(..., description="游戏类型")


class GameLoadResponse(BaseModel):
    """加载游戏进度响应"""
    user_id: int = Field(..., description="用户 ID")
    game_type: str = Field(..., description="游戏类型")
    save_data: Optional[dict] = Field(None, description="游戏存档数据")
    score: int = Field(0, description="分数")
    max_level: int = Field(1, description="最高关卡")
    created_at: Optional[str] = Field(None, description="创建时间")
    updated_at: Optional[str] = Field(None, description="更新时间")


# ============== Repository ==============

def save_game(user_id: int, game_type: str, save_data: dict, score: int, max_level: int) -> bool:
    """
    保存游戏进度（upsert）

    Args:
        user_id: 用户 ID
        game_type: 游戏类型
        save_data: 存档数据
        score: 分数
        max_level: 最高关卡

    Returns:
        保存成功返回 True
    """
    save_data_json = json.dumps(save_data, ensure_ascii=False)
    sql = """
        INSERT INTO game_save (user_id, game_type, save_data, score, max_level)
        VALUES (%s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            save_data = VALUES(save_data),
            score = VALUES(score),
            max_level = VALUES(max_level),
            updated_at = CURRENT_TIMESTAMP
    """
    db.execute(sql, (user_id, game_type, save_data_json, score, max_level))
    return True


def load_game(user_id: int, game_type: str) -> Optional[dict]:
    """
    加载游戏进度

    Args:
        user_id: 用户 ID
        game_type: 游戏类型

    Returns:
        存档记录，不存在则返回 None
    """
    sql = "SELECT * FROM game_save WHERE user_id = %s AND game_type = %s"
    result = db.query(sql, (user_id, game_type))
    if not result:
        return None

    record = result[0]
    # save_data 可能是字符串或已解析的字典
    if isinstance(record.get("save_data"), str):
        record["save_data"] = json.loads(record["save_data"])
    return record


# ============== Router ==============

@router.post("/save", summary="保存游戏进度", description="保存当前游戏进度", response_model=GameSaveResponse)
async def api_save_game(
    request: GameSaveRequest,
    user_info: dict = Depends(verify_token)
):
    """
    保存游戏进度（需要用户验证）

    - **game_type**: 游戏类型，默认 "survivor"
    - **save_data**: 游戏存档数据（JSON 对象）
    - **score**: 当前分数
    - **max_level**: 最高关卡

    每个用户每种游戏类型只保留一份存档，新存档会覆盖旧存档
    """
    user_id = user_info.get("userId")
    if not user_id:
        raise HTTPException(status_code=401, detail="无法获取用户信息")

    try:
        save_game(
            user_id=user_id,
            game_type=request.game_type,
            save_data=request.save_data,
            score=request.score,
            max_level=request.max_level
        )
        return GameSaveResponse(
            message="保存成功",
            user_id=user_id,
            game_type=request.game_type
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存失败：{str(e)}")


@router.get("/load", summary="加载游戏进度", description="加载游戏存档", response_model=GameLoadResponse)
async def api_load_game(
    game_type: str = "survivor",
    user_info: dict = Depends(verify_token)
):
    """
    加载游戏进度（需要用户验证）

    - **game_type**: 游戏类型，默认 "survivor"

    返回用户的游戏存档，如果没有存档则返回默认值
    """
    user_id = user_info.get("userId")
    if not user_id:
        raise HTTPException(status_code=401, detail="无法获取用户信息")

    record = load_game(user_id, game_type)

    if record:
        return GameLoadResponse(
            user_id=user_id,
            game_type=game_type,
            save_data=record.get("save_data"),
            score=record.get("score", 0),
            max_level=record.get("max_level", 1),
            created_at=record.get("created_at"),
            updated_at=record.get("updated_at")
        )
    else:
        # 没有存档，返回默认值
        return GameLoadResponse(
            user_id=user_id,
            game_type=game_type,
            save_data=None,
            score=0,
            max_level=1
        )

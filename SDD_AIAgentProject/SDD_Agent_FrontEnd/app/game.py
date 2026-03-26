"""
用户游戏管理模块
提供游戏的 CRUD 操作接口
"""
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth import verify_token
from layers.mysql_manage import db


router = APIRouter(prefix="/game", tags=["Game"])


# ============== Schema 定义 ==============

class GameCreateRequest(BaseModel):
    """创建游戏请求"""
    task_id: str = Field(..., description="任务 ID", example="task_abc123")
    status: Optional[Literal["draft", "creating", "completed", "failed"]] = Field(
        "draft",
        description="游戏状态"
    )


class GameUpdateRequest(BaseModel):
    """更新游戏请求"""
    status: Literal["draft", "creating", "completed", "failed"] = Field(
        ...,
        description="游戏状态"
    )


class GameListRequest(BaseModel):
    """获取游戏列表请求"""
    page: int = Field(1, description="页码", ge=1)
    page_size: int = Field(20, description="每页数量", ge=1, le=100)


# ============== Repository 函数 ==============

def create_game(user_id: int, task_id: str, status: str = "draft") -> int:
    """创建游戏记录，返回新记录 ID"""
    sql = "INSERT INTO user_game (user_id, task_id, status) VALUES (%s, %s, %s)"
    return db.insert(sql, (user_id, task_id, status))


def get_game_by_id(game_id: int) -> Optional[dict]:
    """根据 ID 获取单个游戏"""
    sql = "SELECT * FROM user_game WHERE id = %s"
    result = db.query(sql, (game_id,))
    return result[0] if result else None


def get_games_by_user(user_id: int, page: int = 1, page_size: int = 20) -> dict:
    """获取用户的游戏列表"""
    offset = (page - 1) * page_size

    # 获取总数
    count_sql = "SELECT COUNT(*) as total FROM user_game WHERE user_id = %s"
    count_result = db.query(count_sql, (user_id,))
    total = count_result[0]["total"] if count_result else 0

    # 获取分页数据
    list_sql = """
        SELECT * FROM user_game
        WHERE user_id = %s
        ORDER BY created_at DESC
        LIMIT %s OFFSET %s
    """
    games = db.query(list_sql, (user_id, page_size, offset))

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "games": games
    }


def update_game(game_id: int, status: str) -> int:
    """更新游戏状态，返回受影响行数"""
    sql = "UPDATE user_game SET status = %s WHERE id = %s"
    return db.execute(sql, (status, game_id))


def delete_game(game_id: int) -> int:
    """删除游戏，返回受影响行数"""
    sql = "DELETE FROM user_game WHERE id = %s"
    return db.execute(sql, (game_id,))


# ============== API 路由 ==============

@router.post("", summary="创建游戏", description="创建新的游戏记录")
async def api_create_game(
    request: GameCreateRequest,
    user_info: dict = Depends(verify_token)
):
    """创建游戏"""
    user_id = user_info.get("userId")
    if not user_id:
        raise HTTPException(status_code=401, detail="无法获取用户信息")

    game_id = create_game(user_id, request.task_id, request.status)
    game = get_game_by_id(game_id)
    return game


@router.get("/list", summary="获取游戏列表", description="获取当前用户的游戏历史记录")
async def api_get_game_list(
    page: int = 1,
    page_size: int = 20,
    user_info: dict = Depends(verify_token)
):
    """获取游戏列表"""
    user_id = user_info.get("userId")
    if not user_id:
        raise HTTPException(status_code=401, detail="无法获取用户信息")

    return get_games_by_user(user_id, page, page_size)


@router.get("/{game_id}", summary="获取游戏详情", description="根据 ID 获取单个游戏信息")
async def api_get_game(
    game_id: int,
    user_info: dict = Depends(verify_token)
):
    """获取单个游戏"""
    user_id = user_info.get("userId")
    game = get_game_by_id(game_id)

    if not game:
        raise HTTPException(status_code=404, detail="游戏不存在")

    # 验证游戏属于当前用户
    if game["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="无权访问此游戏")

    return game


@router.put("/{game_id}", summary="更新游戏", description="更新游戏状态")
async def api_update_game(
    game_id: int,
    request: GameUpdateRequest,
    user_info: dict = Depends(verify_token)
):
    """更新游戏"""
    user_id = user_info.get("userId")
    game = get_game_by_id(game_id)

    if not game:
        raise HTTPException(status_code=404, detail="游戏不存在")

    # 验证游戏属于当前用户
    if game["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="无权修改此游戏")

    update_game(game_id, request.status)
    return get_game_by_id(game_id)


@router.delete("/{game_id}", summary="删除游戏", description="删除指定游戏")
async def api_delete_game(
    game_id: int,
    user_info: dict = Depends(verify_token)
):
    """删除游戏"""
    user_id = user_info.get("userId")
    game = get_game_by_id(game_id)

    if not game:
        raise HTTPException(status_code=404, detail="游戏不存在")

    # 验证游戏属于当前用户
    if game["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="无权删除此游戏")

    delete_game(game_id)
    return {"message": "删除成功", "id": game_id}

from typing import Optional, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.auth import verify_token
from layers.mysql_manage import db

router = APIRouter(prefix="/aiad", tags=["AIAD"])


# ============== Schemas ==============

class AIADConfigRequest(BaseModel):
    data_type: Optional[Literal["ad_games", "game_categorizes", "game_templates"]] = Field(
        None,
        description="指定数据类型: ad_games(广告主游戏), game_categorizes(游戏分类), game_templates(游戏模版)。不传则返回全部"
    )


# ============== Repository ==============

def get_ad_games() -> list:
    """获取所有广告主游戏"""
    sql = "SELECT game_code, game_icon, game_name, cpi, game_ad_url, game_icon_url FROM ad_game"
    return db.query(sql)


def get_game_categorizes() -> list:
    """获取所有游戏分类"""
    sql = "SELECT categorize_code, categorize_name, categorize_icon FROM game_categorize"
    results = db.query(sql)
    # 添加 categorize_icon_url 字段
    base_url = "https://llm-api.synsight.ai/aiad/a0airvana/art/icons/categorizes"
    for item in results:
        if item.get("categorize_icon"):
            item["categorize_icon_url"] = f"{base_url}/{item['categorize_icon']}.png"
    return results


def get_game_templates() -> list:
    """获取所有游戏模版"""
    sql = "SELECT template_code, template_name, categorize_code, template_icon, template_icon_url FROM game_template"
    return db.query(sql)


def get_all_config() -> dict:
    """获取所有配置数据"""
    return {
        "ad_games": get_ad_games(),
        "game_categorizes": get_game_categorizes(),
        "game_templates": get_game_templates()
    }


# ============== Router ==============

@router.post("/config", summary="获取AI广告配置", description="获取AI广告配置数据")
async def get_aiad_config(
    request: AIADConfigRequest,
    _: dict = Depends(verify_token)
):
    """
    获取 AI 广告配置数据（需要用户验证）。

    - **Authorization**: 请求头，用户 Token
    - **data_type**: 可选参数，指定要查询的数据类型
        - `ad_games`: 广告主游戏
        - `game_categorizes`: 游戏分类
        - `game_templates`: 游戏模版
        - 不传: 返回全部数据
    """
    if request.data_type == "ad_games":
        return {"ad_games": get_ad_games()}
    elif request.data_type == "game_categorizes":
        return {"game_categorizes": get_game_categorizes()}
    elif request.data_type == "game_templates":
        return {"game_templates": get_game_templates()}
    else:
        return get_all_config()

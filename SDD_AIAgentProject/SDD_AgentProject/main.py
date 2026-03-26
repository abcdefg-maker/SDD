"""
AI 智能分身后台服务
FastAPI 主入口
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from config.settings import AVATAR_UPLOAD_DIR, DAILY_REFLECTION_HOUR
from api import register_routers

# 确保静态文件目录存在（必须在 StaticFiles 挂载之前）
os.makedirs(AVATAR_UPLOAD_DIR, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时初始化数据库连接池
    from core.database import async_engine
    from api.reflection.service import run_daily_reflection
    from api.game_memory.service import reflect_game_memory

    print("--> FastAPI starting...")

    # 注册 APScheduler 定时任务：每日反思（三层时间蒸馏架构）
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        run_daily_reflection,
        trigger=CronTrigger(hour=DAILY_REFLECTION_HOUR),
        id="daily_reflection",
        name="每日反思 — 历史记忆晋升为长期记忆",
        replace_existing=True,
    )
    scheduler.add_job(
        reflect_game_memory,
        trigger=CronTrigger(hour=DAILY_REFLECTION_HOUR),
        id="daily_game_reflection",
        name="每日游戏反思 — 游戏历史记忆晋升为长期记忆",
        replace_existing=True,
    )
    scheduler.start()
    print(f"--> APScheduler started: daily_reflection at {DAILY_REFLECTION_HOUR}:00")
    print(f"--> APScheduler started: daily_game_reflection at {DAILY_REFLECTION_HOUR}:00")

    yield

    # 关闭时清理资源
    scheduler.shutdown(wait=False)
    print("--> APScheduler shutdown")
    await async_engine.dispose()
    print("--> FastAPI shutdown")


app = FastAPI(
    title="AI 智能分身后台",
    description="提供 AI 分身画像生成、聊天、记忆管理等功能",
    version="1.0.0",
    lifespan=lifespan
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 挂载静态文件
app.mount("/static", StaticFiles(directory="static"), name="static")

# 注册路由
register_routers(app)


@app.get("/")
async def root():
    """健康检查"""
    return {"status": "ok", "service": "AI Avatar Agent"}


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8485)

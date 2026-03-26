import asyncio
import logging
import os
import sys
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app import chat, aiad, game, img, file, game_save, game_analytics
from app.auth import auth_router
from app.chat_history import history_manager

# ============== 日志配置 ==============
# 确保 runtime 目录存在
RUNTIME_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "runtime")
os.makedirs(RUNTIME_DIR, exist_ok=True)

# 生成带时间戳的日志文件名
LOG_FILE = os.path.join(RUNTIME_DIR, f"backend_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log")

# 创建日志格式
log_format = logging.Formatter(
    fmt="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)

# 文件处理器
file_handler = logging.FileHandler(LOG_FILE, encoding="utf-8")
file_handler.setFormatter(log_format)
file_handler.setLevel(logging.INFO)

# 配置根日志器
root_logger = logging.getLogger()
root_logger.setLevel(logging.INFO)
# 清除现有处理器，避免重复
root_logger.handlers.clear()
root_logger.addHandler(file_handler)

# 配置 uvicorn 日志
for logger_name in ["uvicorn", "uvicorn.access", "uvicorn.error"]:
    uv_logger = logging.getLogger(logger_name)
    uv_logger.handlers.clear()
    uv_logger.addHandler(file_handler)
    uv_logger.propagate = False

logger = logging.getLogger(__name__)


async def periodic_cleanup():
    """每10分钟清理过期缓存"""
    while True:
        await asyncio.sleep(600)  # 10分钟
        try:
            history_manager.cleanup_expired()
            logger.info("[ChatHistory] 定时清理完成")
        except Exception as e:
            logger.error(f"[ChatHistory] 定时清理失败: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时：启动队列 worker 和定时清理任务
    logger.info("=" * 50)
    logger.info(f"Airvana Backend 启动 - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info("=" * 50)
    history_manager.start_worker()
    cleanup_task = asyncio.create_task(periodic_cleanup())
    logger.info("[ChatHistory] 定时清理任务已启动")
    yield
    # 关闭时：停止任务
    logger.info("Airvana Backend 关闭中...")
    cleanup_task.cancel()
    try:
        await cleanup_task
    except asyncio.CancelledError:
        pass
    # 停止 worker 并刷新剩余数据
    await history_manager.stop_worker()
    # 清理异步数据库引擎
    from models.base import async_engine
    await async_engine.dispose()
    logger.info("Airvana Backend 已关闭")


app = FastAPI(
    title="Airvana API",
    description="基于 Claude 的流式聊天 API 服务",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS 配置（开发环境允许所有来源）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 确保静态文件目录存在
os.makedirs("static/user-avatars", exist_ok=True)

# 挂载静态文件
app.mount("/static", StaticFiles(directory="static"), name="static")

# 注册路由
app.include_router(auth_router)
app.include_router(chat.router)
app.include_router(aiad.router)
app.include_router(game.router)
app.include_router(img.router)
app.include_router(file.router)
app.include_router(game_save.router)
app.include_router(game_analytics.router)

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8484,
        log_config=None,  # 禁用 uvicorn 默认日志配置，使用我们自定义的
    )
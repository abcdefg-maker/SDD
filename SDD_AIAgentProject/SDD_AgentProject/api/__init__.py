from fastapi import FastAPI


def import_all_models():
    """确保 Alembic 能发现所有 ORM 模型"""
    from api.avatar.models import AvatarCreation, AvatarProfile
    from api.chat.models import AvatarChatHistory, AvatarChatSession
    from api.memory.models import AvatarHistoricalMemory, AvatarLongTermMemory
    from api.reflection.models import AvatarReflectionLog
    from api.game_memory.models import GameEventLog, GameHistoricalMemory, GameLongTermMemory


def register_routers(app: FastAPI):
    from api.avatar.router import router as avatar_router
    from api.chat.router import router as chat_router
    from api.reflection.router import router as reflection_router
    from api.task.router import router as task_router
    from api.game_memory.router import router as game_memory_router
    app.include_router(avatar_router)
    app.include_router(chat_router)
    app.include_router(reflection_router)
    app.include_router(task_router)
    app.include_router(game_memory_router)

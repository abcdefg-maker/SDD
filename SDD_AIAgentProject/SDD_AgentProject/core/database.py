"""
SQLAlchemy Base 配置
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from layers.mysql_manage import DB_CONFIG


class Base(DeclarativeBase):
    """所有模型的基类"""
    pass


# 同步引擎（用于 Alembic 迁移）
SYNC_DATABASE_URL = (
    f"mysql+pymysql://{DB_CONFIG['user']}:{DB_CONFIG['password']}"
    f"@{DB_CONFIG['host']}/{DB_CONFIG['db']}?charset={DB_CONFIG['charset']}"
)
sync_engine = create_engine(SYNC_DATABASE_URL, echo=False)

# 异步引擎（用于应用运行时）
ASYNC_DATABASE_URL = (
    f"mysql+aiomysql://{DB_CONFIG['user']}:{DB_CONFIG['password']}"
    f"@{DB_CONFIG['host']}/{DB_CONFIG['db']}?charset={DB_CONFIG['charset']}"
)
async_engine = create_async_engine(ASYNC_DATABASE_URL, echo=False)

# 异步 Session 工厂
AsyncSessionLocal = sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False
)


async def get_db_session():
    """获取数据库会话（用于 FastAPI 依赖注入）"""
    async with AsyncSessionLocal() as session:
        yield session

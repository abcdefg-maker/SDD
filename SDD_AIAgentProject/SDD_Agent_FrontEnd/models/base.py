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


# 构造 URL 时忽略 pymysql 特有的 cursorclass 键
_url_config = {k: v for k, v in DB_CONFIG.items() if k not in ("cursorclass", "minsize", "maxsize")}

# 同步引擎（用于 Alembic 迁移）
SYNC_DATABASE_URL = (
    f"mysql+pymysql://{_url_config['user']}:{_url_config['password']}"
    f"@{_url_config['host']}/{_url_config['db']}?charset={_url_config['charset']}"
)
sync_engine = create_engine(SYNC_DATABASE_URL, echo=False)

# 异步引擎（用于应用运行时）
ASYNC_DATABASE_URL = (
    f"mysql+aiomysql://{_url_config['user']}:{_url_config['password']}"
    f"@{_url_config['host']}/{_url_config['db']}?charset={_url_config['charset']}"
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
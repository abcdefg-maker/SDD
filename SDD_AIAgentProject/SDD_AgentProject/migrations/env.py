"""
Alembic 迁移环境配置
"""
import sys
from logging.config import fileConfig
from pathlib import Path

from sqlalchemy import engine_from_config, pool
from alembic import context

# 添加项目根目录到 sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

from layers.mysql_manage import DB_CONFIG
from core.database import Base
from api import import_all_models

# 确保所有模型被导入
import_all_models()

# Alembic Config 对象
config = context.config

# 动态设置数据库 URL
DATABASE_URL = (
    f"mysql+pymysql://{DB_CONFIG['user']}:{DB_CONFIG['password']}"
    f"@{DB_CONFIG['host']}/{DB_CONFIG['db']}?charset={DB_CONFIG['charset']}"
)
config.set_main_option("sqlalchemy.url", DATABASE_URL)

# 配置日志
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 设置 target_metadata 用于自动生成迁移
target_metadata = Base.metadata

# 只跟踪我们定义的表，忽略数据库中的其他表
MANAGED_TABLES = {"avatar_creation", "avatar_profile", "avatar_chat_history", "avatar_chat_session", "avatar_historical_memory", "avatar_long_term_memory", "avatar_reflection_log", "game_event_log", "game_historical_memory", "game_long_term_memory"}


def include_object(object, name, type_, reflected, compare_to):
    """过滤器：只管理我们定义的表"""
    if type_ == "table":
        return name in MANAGED_TABLES
    return True


def run_migrations_offline() -> None:
    """离线模式运行迁移（只生成 SQL，不执行）"""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_object=include_object,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """在线模式运行迁移"""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_object=include_object,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

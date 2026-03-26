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
from models import Base

# Alembic Config 对象
config = context.config

# 动态设置数据库 URL（忽略 pymysql 特有的 cursorclass 键）
_url_config = {k: v for k, v in DB_CONFIG.items() if k not in ("cursorclass",)}
DATABASE_URL = (
    f"mysql+pymysql://{_url_config['user']}:{_url_config['password']}"
    f"@{_url_config['host']}/{_url_config['db']}?charset={_url_config['charset']}"
)
config.set_main_option("sqlalchemy.url", DATABASE_URL)

# 配置日志
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 设置 target_metadata 用于自动生成迁移
target_metadata = Base.metadata

# 只跟踪 users 表，忽略数据库中的其他表
MANAGED_TABLES = {"users"}

# 使用独立的版本表，避免与 Avatar 项目冲突
VERSION_TABLE = "alembic_version_airvana"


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
        version_table=VERSION_TABLE,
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
            version_table=VERSION_TABLE,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

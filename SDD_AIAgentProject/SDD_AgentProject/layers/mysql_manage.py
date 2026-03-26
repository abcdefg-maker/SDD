"""
MySQL 异步连接池管理
使用 aiomysql 实现异步数据库操作
"""
import json
from decimal import Decimal
from datetime import datetime, date
from contextlib import asynccontextmanager

import os

import aiomysql

# 数据库配置
GLOBAL_MYSQL_USERNAME = os.environ.get("GLOBAL_MYSQL_USERNAME", "")
GLOBAL_MYSQL_PASSWORD = os.environ.get("GLOBAL_MYSQL_PASSWORD", "")
DB_CONFIG = {
    "host": "asm5712-cluster.cluster-cmkbamxb6k6y.us-west-2.rds.amazonaws.com",
    "db": "airvana_ai",
    "user": GLOBAL_MYSQL_USERNAME,
    "password": GLOBAL_MYSQL_PASSWORD,
    "charset": "utf8mb4",
    "minsize": 1,
    "maxsize": 10,
}


class JsonEncoder(json.JSONEncoder):
    """JSON 编码器，处理 Decimal 和 datetime 类型"""
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        return super().default(obj)


class AsyncDatabase:
    """异步数据库连接池管理"""

    _pool: aiomysql.Pool = None

    @classmethod
    async def init_pool(cls, config: dict = None):
        """初始化连接池"""
        if cls._pool is not None:
            return

        cfg = config or DB_CONFIG
        cls._pool = await aiomysql.create_pool(
            host=cfg["host"],
            db=cfg["db"],
            user=cfg["user"],
            password=cfg["password"],
            charset=cfg["charset"],
            minsize=cfg.get("minsize", 1),
            maxsize=cfg.get("maxsize", 10),
            autocommit=True,
            cursorclass=aiomysql.DictCursor
        )
        print(f'--> async pool connected to {cfg["db"]}')

    @classmethod
    async def close_pool(cls):
        """关闭连接池"""
        if cls._pool:
            cls._pool.close()
            await cls._pool.wait_closed()
            cls._pool = None
            print('--> async pool closed')

    @classmethod
    @asynccontextmanager
    async def get_conn(cls):
        """获取连接（上下文管理器）"""
        if cls._pool is None:
            await cls.init_pool()
        async with cls._pool.acquire() as conn:
            yield conn

    @classmethod
    async def query(cls, sql: str, params: tuple = None) -> list:
        """执行查询并返回结果"""
        async with cls.get_conn() as conn:
            async with conn.cursor() as cursor:
                await cursor.execute(sql, params)
                result = await cursor.fetchall()
                # 转换为标准 JSON 格式
                result_json = json.dumps(result, cls=JsonEncoder, ensure_ascii=False)
                result = json.loads(result_json)
        return result

    @classmethod
    async def query_one(cls, sql: str, params: tuple = None) -> dict:
        """执行查询并返回单条结果"""
        result = await cls.query(sql, params)
        return result[0] if result else None

    @classmethod
    async def execute(cls, sql: str, params: tuple = None) -> int:
        """执行写操作（INSERT/UPDATE/DELETE），返回受影响行数"""
        async with cls.get_conn() as conn:
            async with conn.cursor() as cursor:
                affected_rows = await cursor.execute(sql, params)
        return affected_rows

    @classmethod
    async def insert(cls, sql: str, params: tuple = None) -> int:
        """插入数据，返回新记录 ID"""
        async with cls.get_conn() as conn:
            async with conn.cursor() as cursor:
                await cursor.execute(sql, params)
                return cursor.lastrowid

    @classmethod
    async def batch_insert(cls, sql: str, params_list: list) -> int:
        """批量插入数据，返回受影响行数"""
        if not params_list:
            return 0
        async with cls.get_conn() as conn:
            async with conn.cursor() as cursor:
                affected_rows = await cursor.executemany(sql, params_list)
        return affected_rows


# 便捷别名
db = AsyncDatabase

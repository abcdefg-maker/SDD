import json
from decimal import Decimal
from datetime import datetime

import pymysql

# 数据库配置
DB_CONFIG = {
    "host": "asm5712-cluster.cluster-cmkbamxb6k6y.us-west-2.rds.amazonaws.com",
    "db": "airvana_ai",
    "user": "dev_cdp",
    "password": "ct9SM0ArTUNQwCuUl",
    "charset": "utf8mb4",
    "cursorclass": pymysql.cursors.DictCursor
}


class JsonEncoder(json.JSONEncoder):
    """JSON 编码器，处理 Decimal 和 datetime 类型"""
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        if isinstance(obj, datetime):
            # 保留2位毫秒精度
            return obj.strftime('%Y-%m-%d %H:%M:%S') + f".{obj.microsecond // 10000:02d}"
        return super().default(obj)


class Database:
    """数据库连接管理"""

    def __init__(self, config: dict = None):
        self.config = config or DB_CONFIG
        self.connection = None
        self._connect()

    def _connect(self):
        """建立数据库连接"""
        self.connection = pymysql.connect(**self.config)
        print(f'--> connect to {self.config["db"]} success!')

    def reconnect(self):
        """检查连接状态，断开则重连"""
        try:
            self.connection.ping(reconnect=True)
        except pymysql.MySQLError as e:
            print("MySQL Error: ", e)

    def query(self, sql: str, params: tuple = None) -> list:
        """执行查询并返回结果"""
        self.reconnect()
        with self.connection.cursor() as cursor:
            cursor.execute(sql, params)
            result = cursor.fetchall()
            result_json = json.dumps(result, cls=JsonEncoder, ensure_ascii=False)
            result = json.loads(result_json)
        return result

    def execute(self, sql: str, params: tuple = None) -> int:
        """执行写操作（INSERT/UPDATE/DELETE），返回受影响行数"""
        self.reconnect()
        with self.connection.cursor() as cursor:
            affected_rows = cursor.execute(sql, params)
            self.connection.commit()
        return affected_rows

    def insert(self, sql: str, params: tuple = None) -> int:
        """插入数据，返回新记录 ID"""
        self.reconnect()
        with self.connection.cursor() as cursor:
            cursor.execute(sql, params)
            self.connection.commit()
            return cursor.lastrowid

    def batch_insert(self, sql: str, params_list: list) -> int:
        """批量插入数据，返回受影响行数"""
        if not params_list:
            return 0
        self.reconnect()
        with self.connection.cursor() as cursor:
            affected_rows = cursor.executemany(sql, params_list)
            self.connection.commit()
        return affected_rows

    def close(self):
        """关闭连接"""
        if self.connection:
            self.connection.close()

    def __del__(self):
        self.close()


# 默认数据库实例
db = Database()

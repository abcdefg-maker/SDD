"""
测试配置
使用 SQLite 内存数据库 + Mock GPT API
"""
import asyncio
import json
from unittest.mock import AsyncMock, patch, MagicMock

import pytest
import pytest_asyncio
from sqlalchemy import event
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from core.database import Base
from core.deps import UserInfo


# SQLite 异步内存引擎
TEST_ENGINE = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)

TestSessionLocal = sessionmaker(
    bind=TEST_ENGINE,
    class_=AsyncSession,
    expire_on_commit=False,
)


@pytest.fixture(scope="session")
def event_loop():
    """全局事件循环"""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    """每个测试前重建数据库表"""
    async with TEST_ENGINE.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with TEST_ENGINE.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def session():
    """提供测试用数据库 session"""
    async with TestSessionLocal() as s:
        yield s


# Mock GPT 返回的画像数据
MOCK_BASIC_INFO = {
    "name": "张三",
    "gender": "男",
    "birthdate": "1990-01-15",
    "country": "中国",
    "address": "北京市",
    "language": "中文",
    "education": "本科",
    "occupation": "软件工程师",
    "core_values": "追求卓越",
    "interests": "编程、阅读",
    "speaking_style": "语气温和理性，喜欢用技术类比",
    "catchphrases": "有意思,让我想想,本质上来说",
}

MOCK_BIG_FIVE = {
    "O": {"score": 75, "desc": "喜欢探索"},
    "C": {"score": 80, "desc": "做事有条理"},
    "E": {"score": 60, "desc": "适度社交"},
    "A": {"score": 70, "desc": "乐于助人"},
    "N": {"score": 30, "desc": "情绪稳定"},
}

MOCK_SCHWARTZ = {
    "self_direction": {"score": 80, "desc": "重视独立思考"},
    "stimulation": {"score": 60, "desc": "适度追求新鲜感"},
    "hedonism": {"score": 50, "desc": "适度享乐"},
    "achievement": {"score": 75, "desc": "追求个人成功"},
    "power": {"score": 40, "desc": "不太追求权力"},
    "security": {"score": 65, "desc": "重视稳定"},
    "conformity": {"score": 55, "desc": "适度遵守规范"},
    "tradition": {"score": 45, "desc": "适度尊重传统"},
    "benevolence": {"score": 70, "desc": "关心他人"},
    "universalism": {"score": 60, "desc": "关注公益"},
}

MOCK_EXAMPLE_DIALOGUES = [
    {"user": "你平时喜欢做什么？", "assistant": "我比较喜欢写代码和看技术书籍，有意思的项目能让我废寝忘食。"},
    {"user": "工作压力大吗？", "assistant": "本质上来说，压力是有的，但合理安排时间就好。"},
]

MOCK_REFLECTION_RESULT = {
    "memories": [
        {"memory": "用户喜欢喝咖啡", "memory_type": "preference", "importance": 3},
        {"memory": "用户在北京工作", "memory_type": "fact", "importance": 4},
    ],
    "profile_updates": {
        "interests": "编程、阅读、咖啡",
    },
}

MOCK_CONSOLIDATION_RESULT = {
    "memories": [
        {"memory": "用户喜欢编程", "memory_type": "preference", "importance": 3},
        {"memory": "用户住在上海", "memory_type": "fact", "importance": 4},
    ],
}

MOCK_EPISODIC_SUMMARY = {
    "summary": "用户讨论了 Python 学习进展，分享了最近在看的技术书籍。",
    "topics": "Python,学习,技术书籍",
}


@pytest.fixture
def mock_gpt():
    """Mock GPT API 调用"""
    mock = AsyncMock()

    async def mock_json_completion(messages, model=None, temperature=None):
        content = messages[0]["content"] if messages else ""
        if "基础信息" in content or "基础身份" in content:
            return json.dumps(MOCK_BASIC_INFO), None
        elif "大五人格" in content or "Big Five" in content:
            return json.dumps(MOCK_BIG_FIVE), None
        elif "Schwartz" in content:
            return json.dumps(MOCK_SCHWARTZ), None
        elif "对话示例" in content:
            return json.dumps(MOCK_EXAMPLE_DIALOGUES), None
        elif "分析专家" in content or "反思" in content:
            return json.dumps(MOCK_REFLECTION_RESULT), None
        elif "记忆压缩" in content:
            return json.dumps(MOCK_CONSOLIDATION_RESULT), None
        elif "对话摘要" in content or "摘要专家" in content:
            return json.dumps(MOCK_EPISODIC_SUMMARY), None
        return json.dumps({}), None

    async def mock_stream(messages, model=None, temperature=None):
        yield "你好"
        yield "！"
        yield "我是AI分身。"

    mock.get_json_completion = AsyncMock(side_effect=mock_json_completion)
    mock.get_completion = AsyncMock(return_value=("你好！我是AI分身。", None))
    mock.stream_completion = mock_stream

    return mock


@pytest_asyncio.fixture
async def test_user():
    """返回 mock 用户信息（不再创建真实 User）"""
    user_info = UserInfo(id=1, username="testuser", email="test@example.com")
    return user_info

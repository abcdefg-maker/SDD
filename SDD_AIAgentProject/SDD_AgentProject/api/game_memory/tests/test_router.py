"""
游戏记忆 Router 层测试
覆盖测试清单 6-8：事件上报接口、记忆查询接口、三层全量查询

TDD 先行 -- 基于 specs/记忆管理.md 第 12 章和 tasks/ 任务文件中的设计编写，
实现代码尚不存在，由 sdd-developer 后续实现使测试通过。
"""
from unittest.mock import patch, AsyncMock

import pytest
from httpx import AsyncClient, ASGITransport

from main import app
from core.database import get_db_session
from core.deps import get_current_user, UserInfo
from conftest import TestSessionLocal

from api.game_memory.models import (
    GameEventLog,
    GameHistoricalMemory,
    GameLongTermMemory,
)


# ========== 依赖覆盖 ==========


async def override_get_db_session():
    """覆盖数据库 session 依赖"""
    async with TestSessionLocal() as session:
        yield session


async def override_get_current_user():
    """覆盖认证依赖，返回 mock 用户"""
    return UserInfo(id=1, username="testuser", email="test@example.com")


app.dependency_overrides[get_db_session] = override_get_db_session


@pytest.fixture(autouse=True)
def setup_auth_override():
    """每个测试前注入 FakeUser，测试后清理"""
    app.dependency_overrides[get_current_user] = override_get_current_user
    yield
    app.dependency_overrides.pop(get_current_user, None)


# ========== 辅助函数 ==========


async def _seed_game_events(client_session, user_id, game_id, count):
    """通过 DB session 直接插入测试事件数据"""
    async with TestSessionLocal() as session:
        for i in range(count):
            event = GameEventLog(
                user_id=str(user_id),
                game_id=game_id,
                game_type="puzzle",
                game_session_id=f"gsess_{i}",
                event_type="game_end",
                event_data={"score": 100 + i},
                is_distilled=False,
            )
            session.add(event)
        await session.commit()


async def _seed_game_historical_memories(user_id, game_id, count):
    """通过 DB session 直接插入测试中期记忆"""
    async with TestSessionLocal() as session:
        for i in range(count):
            mem = GameHistoricalMemory(
                user_id=str(user_id),
                game_id=game_id,
                game_type="puzzle",
                memory=f"中期记忆_{i}",
                importance=5 + i % 5,
                is_reflected=False,
            )
            session.add(mem)
        await session.commit()


async def _seed_game_long_term_memories(user_id, count):
    """通过 DB session 直接插入测试长期记忆"""
    async with TestSessionLocal() as session:
        for i in range(count):
            mem = GameLongTermMemory(
                user_id=str(user_id),
                memory=f"长期记忆_{i}",
                importance=6 + i % 4,
                repeat_count=1 + i,
            )
            session.add(mem)
        await session.commit()


# ==========================================================================
# 测试 6：事件上报接口 POST /avatar/game-event
# ==========================================================================


@pytest.mark.asyncio
async def test_post_game_event_single():
    """单条事件上报成功"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/avatar/game-event", json={
            "events": [
                {
                    "game_id": "game_001",
                    "game_type": "puzzle",
                    "game_session_id": "gsess_001",
                    "event_type": "game_end",
                    "event_data": {"score": 1200, "duration_sec": 300, "result": "win"},
                }
            ]
        })
    assert response.status_code == 200
    data = response.json()
    assert "event_ids" in data
    assert len(data["event_ids"]) == 1


@pytest.mark.asyncio
async def test_post_game_event_batch():
    """批量事件上报成功"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/avatar/game-event", json={
            "events": [
                {
                    "game_id": "game_002",
                    "game_type": "runner",
                    "game_session_id": "gsess_002",
                    "event_type": "game_start",
                    "event_data": {"level": 1},
                },
                {
                    "game_id": "game_002",
                    "game_type": "runner",
                    "game_session_id": "gsess_002",
                    "event_type": "level_pass",
                    "event_data": {"level": 1, "score": 500},
                },
                {
                    "game_id": "game_002",
                    "game_type": "runner",
                    "game_session_id": "gsess_002",
                    "event_type": "game_end",
                    "event_data": {"score": 2000, "result": "win"},
                },
            ]
        })
    assert response.status_code == 200
    data = response.json()
    assert len(data["event_ids"]) == 3


@pytest.mark.asyncio
async def test_post_game_event_requires_auth():
    """事件上报需要认证"""
    # 移除认证覆盖
    app.dependency_overrides.pop(get_current_user, None)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/avatar/game-event", json={
            "events": [
                {
                    "game_id": "game_003",
                    "game_type": "puzzle",
                    "game_session_id": "gsess_003",
                    "event_type": "game_end",
                    "event_data": {},
                }
            ]
        })
    # 无 Bearer token 应返回 401 或 403
    assert response.status_code in (401, 403)

    # 恢复认证覆盖
    app.dependency_overrides[get_current_user] = override_get_current_user


# ==========================================================================
# 测试 7：记忆查询接口 GET 各层记忆端点
# ==========================================================================


@pytest.mark.asyncio
async def test_get_game_events_api():
    """GET /avatar/game-memory/events/{game_id} 查看原始事件"""
    # 先插入数据
    await _seed_game_events(None, "1", "game_ev_api", 5)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/game-memory/events/game_ev_api")
    assert response.status_code == 200
    data = response.json()
    assert "events" in data
    assert len(data["events"]) == 5


@pytest.mark.asyncio
async def test_get_game_historical_api():
    """GET /avatar/game-memory/historical/{game_id} 查看中期记忆"""
    await _seed_game_historical_memories("1", "game_hm_api", 3)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/game-memory/historical/game_hm_api")
    assert response.status_code == 200
    data = response.json()
    assert "memories" in data
    assert len(data["memories"]) == 3


@pytest.mark.asyncio
async def test_get_game_long_term_api():
    """GET /avatar/game-memory/long-term 查看长期记忆（跨游戏）"""
    await _seed_game_long_term_memories("1", 4)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/game-memory/long-term")
    assert response.status_code == 200
    data = response.json()
    assert "memories" in data
    assert len(data["memories"]) == 4


@pytest.mark.asyncio
async def test_get_game_events_requires_auth():
    """记忆查询需要认证"""
    app.dependency_overrides.pop(get_current_user, None)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/game-memory/events/game_xxx")
    assert response.status_code in (401, 403)

    app.dependency_overrides[get_current_user] = override_get_current_user


# ==========================================================================
# 测试 8：三层全量查询 GET /avatar/game-memory/all
# ==========================================================================


@pytest.mark.asyncio
async def test_get_all_game_memory():
    """GET /avatar/game-memory/all 三层数据正确聚合"""
    user_id = "1"

    # 插入各层数据
    await _seed_game_events(None, user_id, "game_all_1", 3)
    await _seed_game_historical_memories(user_id, "game_all_1", 2)
    await _seed_game_long_term_memories(user_id, 2)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/game-memory/all")
    assert response.status_code == 200
    data = response.json()

    # 验证三层数据都有返回
    assert "events" in data
    assert "historical_memories" in data
    assert "long_term_memories" in data

    # 验证数据量
    assert len(data["events"]) >= 3
    assert len(data["historical_memories"]) >= 2
    assert len(data["long_term_memories"]) >= 2

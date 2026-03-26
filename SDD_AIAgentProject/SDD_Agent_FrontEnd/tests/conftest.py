"""
Airvana API 测试公共配置
"""
import pytest
import uuid

# ======================== 配置 ========================

# 测试环境（本地）
BASE_URL = "http://localhost:8484"

# 测试环境（生产）
# BASE_URL = "http://34.220.119.9:8484"

# 测试 Token（预留用户）
TEST_TOKEN = "Bearer reserved-lijianli-ai-front-a1b2c3d4e5f6"
TEST_USER_ID = 10001

# ======================== Fixtures ========================

@pytest.fixture
def base_url():
    """API 基础地址"""
    return BASE_URL


@pytest.fixture
def auth_headers():
    """带认证的请求头"""
    return {
        "Authorization": TEST_TOKEN,
        "Content-Type": "application/json"
    }


@pytest.fixture
def no_auth_headers():
    """不带认证的请求头"""
    return {
        "Content-Type": "application/json"
    }


@pytest.fixture
def session_id():
    """生成唯一会话 ID"""
    return str(uuid.uuid4())


@pytest.fixture
def user_id():
    """测试用户 ID"""
    return TEST_USER_ID

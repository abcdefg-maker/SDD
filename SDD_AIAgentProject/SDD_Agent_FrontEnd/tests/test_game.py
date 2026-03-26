"""
游戏管理模块接口测试 - 正向测试
接口：
- POST /game - 创建游戏
- GET /game/list - 获取游戏列表
- GET /game/{game_id} - 获取游戏详情
- PUT /game/{game_id} - 更新游戏状态
- DELETE /game/{game_id} - 删除游戏
"""
import pytest
import requests
import uuid


class TestGame:
    """游戏管理接口正向测试"""

    @pytest.fixture
    def created_game(self, base_url, auth_headers):
        """创建测试游戏并在测试后清理"""
        # 创建游戏
        task_id = str(uuid.uuid4())
        response = requests.post(
            f"{base_url}/game",
            headers=auth_headers,
            json={"task_id": task_id}
        )
        game = response.json()
        game_id = game.get("id")

        yield game

        # 清理：删除测试游戏
        if game_id:
            requests.delete(
                f"{base_url}/game/{game_id}",
                headers=auth_headers
            )

    @pytest.mark.game
    @pytest.mark.smoke
    def test_create_game(self, base_url, auth_headers):
        """POST /game - 创建游戏"""
        task_id = str(uuid.uuid4())
        response = requests.post(
            f"{base_url}/game",
            headers=auth_headers,
            json={"task_id": task_id}
        )

        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data.get("task_id") == task_id
        print(f"\n  创建游戏 ID: {data['id']}")

        # 清理
        requests.delete(f"{base_url}/game/{data['id']}", headers=auth_headers)

    @pytest.mark.game
    @pytest.mark.smoke
    def test_get_game_list(self, base_url, auth_headers):
        """GET /game/list - 获取游戏列表"""
        response = requests.get(
            f"{base_url}/game/list",
            headers=auth_headers,
            params={"page": 1, "page_size": 10}
        )

        assert response.status_code == 200
        data = response.json()
        assert "total" in data
        assert "games" in data
        assert isinstance(data["games"], list)
        print(f"\n  游戏总数: {data['total']}")

    @pytest.mark.game
    def test_get_game_detail(self, base_url, auth_headers, created_game):
        """GET /game/{game_id} - 获取游戏详情"""
        game_id = created_game["id"]
        response = requests.get(
            f"{base_url}/game/{game_id}",
            headers=auth_headers
        )

        assert response.status_code == 200
        data = response.json()
        assert data.get("id") == game_id
        print(f"\n  游戏详情: ID={data['id']}, 状态={data.get('status')}")

    @pytest.mark.game
    def test_update_game_status(self, base_url, auth_headers, created_game):
        """PUT /game/{game_id} - 更新游戏状态"""
        game_id = created_game["id"]
        response = requests.put(
            f"{base_url}/game/{game_id}",
            headers=auth_headers,
            json={"status": "completed"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "completed"
        print(f"\n  更新状态: {data.get('status')}")

    @pytest.mark.game
    def test_delete_game(self, base_url, auth_headers):
        """DELETE /game/{game_id} - 删除游戏"""
        # 先创建一个游戏
        task_id = str(uuid.uuid4())
        create_resp = requests.post(
            f"{base_url}/game",
            headers=auth_headers,
            json={"task_id": task_id}
        )
        game_id = create_resp.json().get("id")

        # 删除游戏
        response = requests.delete(
            f"{base_url}/game/{game_id}",
            headers=auth_headers
        )

        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"\n  删除结果: {data['message']}")

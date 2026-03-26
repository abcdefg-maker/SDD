"""
游戏存档模块接口测试 - 正向测试
接口：
- POST /game-save/save - 保存游戏进度
- GET /game-save/load - 加载游戏进度
"""
import pytest
import requests
import json


class TestGameSave:
    """游戏存档接口正向测试"""

    @pytest.fixture
    def test_game_type(self):
        """测试用游戏类型"""
        return "test_game_api"

    @pytest.mark.game_save
    @pytest.mark.smoke
    def test_save_game_progress(self, base_url, auth_headers, test_game_type):
        """POST /game-save/save - 保存游戏进度"""
        save_data = {
            "level": 5,
            "coins": 1000,
            "items": ["sword", "shield"],
            "position": {"x": 100, "y": 200}
        }

        response = requests.post(
            f"{base_url}/game-save/save",
            headers=auth_headers,
            json={
                "game_type": test_game_type,
                "save_data": save_data,
                "score": 5000,
                "max_level": 5
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert data.get("game_type") == test_game_type
        print(f"\n  保存成功: {data.get('message')}")

    @pytest.mark.game_save
    @pytest.mark.smoke
    def test_load_game_progress(self, base_url, auth_headers, test_game_type):
        """GET /game-save/load - 加载游戏进度"""
        # 先保存一条数据
        save_data = {"test_key": "test_value"}
        requests.post(
            f"{base_url}/game-save/save",
            headers=auth_headers,
            json={
                "game_type": test_game_type,
                "save_data": save_data,
                "score": 100,
                "max_level": 1
            }
        )

        # 加载数据
        response = requests.get(
            f"{base_url}/game-save/load",
            headers=auth_headers,
            params={"game_type": test_game_type}
        )

        assert response.status_code == 200
        data = response.json()
        assert data.get("game_type") == test_game_type
        assert "save_data" in data
        assert "score" in data
        print(f"\n  加载成功: score={data.get('score')}, max_level={data.get('max_level')}")

    @pytest.mark.game_save
    def test_save_and_load_cycle(self, base_url, auth_headers, test_game_type):
        """完整的保存-加载周期测试"""
        # 准备测试数据
        original_data = {
            "player_name": "TestPlayer",
            "inventory": ["item1", "item2", "item3"],
            "stats": {
                "hp": 100,
                "mp": 50,
                "exp": 1234
            }
        }
        original_score = 9999
        original_level = 10

        # 保存
        save_resp = requests.post(
            f"{base_url}/game-save/save",
            headers=auth_headers,
            json={
                "game_type": test_game_type,
                "save_data": original_data,
                "score": original_score,
                "max_level": original_level
            }
        )
        assert save_resp.status_code == 200

        # 加载并验证
        load_resp = requests.get(
            f"{base_url}/game-save/load",
            headers=auth_headers,
            params={"game_type": test_game_type}
        )
        assert load_resp.status_code == 200

        loaded = load_resp.json()
        assert loaded.get("score") == original_score
        assert loaded.get("max_level") == original_level

        # 验证 save_data 内容
        loaded_save_data = loaded.get("save_data")
        if isinstance(loaded_save_data, str):
            loaded_save_data = json.loads(loaded_save_data)

        assert loaded_save_data.get("player_name") == original_data["player_name"]
        print(f"\n  保存-加载周期验证通过")
        print(f"  玩家名: {loaded_save_data.get('player_name')}")
        print(f"  分数: {loaded.get('score')}")
        print(f"  最高关卡: {loaded.get('max_level')}")

    @pytest.mark.game_save
    def test_load_default_game_type(self, base_url, auth_headers):
        """GET /game-save/load - 使用默认游戏类型（survivor）"""
        response = requests.get(
            f"{base_url}/game-save/load",
            headers=auth_headers
            # 不传 game_type，使用默认值
        )

        # 可能返回 200（有数据）或 404（无数据）
        assert response.status_code in [200, 404]

        if response.status_code == 200:
            data = response.json()
            assert data.get("game_type") == "survivor"
            print(f"\n  默认游戏类型存档存在")
        else:
            print(f"\n  默认游戏类型存档不存在（预期行为）")

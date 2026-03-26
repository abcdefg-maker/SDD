"""
AI广告配置模块接口测试 - 正向测试
接口：
- POST /aiad/config - 获取AI广告配置
"""
import pytest
import requests


class TestAIAD:
    """AI广告配置接口正向测试"""

    @pytest.mark.aiad
    @pytest.mark.smoke
    def test_get_config_all(self, base_url, auth_headers):
        """POST /aiad/config - 获取全部配置（不传 data_type）"""
        response = requests.post(
            f"{base_url}/aiad/config",
            headers=auth_headers,
            json={}
        )

        assert response.status_code == 200
        data = response.json()

        # 应包含三类数据
        assert "ad_games" in data
        assert "game_categorizes" in data
        assert "game_templates" in data
        print(f"\n  广告游戏数: {len(data['ad_games'])}")
        print(f"  游戏分类数: {len(data['game_categorizes'])}")
        print(f"  游戏模版数: {len(data['game_templates'])}")

    @pytest.mark.aiad
    def test_get_config_ad_games(self, base_url, auth_headers):
        """POST /aiad/config - 获取广告游戏列表"""
        response = requests.post(
            f"{base_url}/aiad/config",
            headers=auth_headers,
            json={"data_type": "ad_games"}
        )

        assert response.status_code == 200
        data = response.json()
        assert "ad_games" in data
        assert isinstance(data["ad_games"], list)

    @pytest.mark.aiad
    def test_get_config_game_categorizes(self, base_url, auth_headers):
        """POST /aiad/config - 获取游戏分类列表"""
        response = requests.post(
            f"{base_url}/aiad/config",
            headers=auth_headers,
            json={"data_type": "game_categorizes"}
        )

        assert response.status_code == 200
        data = response.json()
        assert "game_categorizes" in data
        assert isinstance(data["game_categorizes"], list)

    @pytest.mark.aiad
    def test_get_config_game_templates(self, base_url, auth_headers):
        """POST /aiad/config - 获取游戏模版列表"""
        response = requests.post(
            f"{base_url}/aiad/config",
            headers=auth_headers,
            json={"data_type": "game_templates"}
        )

        assert response.status_code == 200
        data = response.json()
        assert "game_templates" in data
        assert isinstance(data["game_templates"], list)

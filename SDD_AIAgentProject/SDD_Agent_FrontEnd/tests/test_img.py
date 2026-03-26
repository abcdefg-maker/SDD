"""
图片生成模块接口测试 - 正向测试
接口：
- POST /img/generate - 生成图片
- GET /img/status/{task_id} - 查询生成状态
- GET /img/file - 获取图片文件
"""
import pytest
import requests
import time


class TestImage:
    """图片生成接口正向测试"""

    @pytest.mark.img
    @pytest.mark.smoke
    def test_generate_image(self, base_url, no_auth_headers):
        """POST /img/generate - 生成图片（异步任务）"""
        # 注意：需要确保 prompts 目录下有对应的提示词文件
        response = requests.post(
            f"{base_url}/img/generate",
            headers=no_auth_headers,
            json={"path": "test/sample.txt"}  # 需要存在的提示词文件
        )

        # 如果文件不存在会返回 404，这里我们只测试接口能正常响应
        if response.status_code == 200:
            data = response.json()
            assert "task_id" in data
            assert data.get("status") == "processing"
            print(f"\n  任务 ID: {data['task_id']}")
        elif response.status_code == 404:
            print("\n  跳过：提示词文件不存在")
            pytest.skip("提示词文件不存在")
        else:
            # 其他状态码表示接口有问题
            assert False, f"接口返回异常状态码: {response.status_code}"

    @pytest.mark.img
    def test_get_image_status(self, base_url, no_auth_headers):
        """GET /img/status/{task_id} - 查询生成状态"""
        # 使用一个模拟的 task_id 测试接口响应格式
        task_id = "test-task-id-12345"
        response = requests.get(
            f"{base_url}/img/status/{task_id}",
            headers=no_auth_headers
        )

        # 任务不存在会返回 404，但接口本身应该正常工作
        assert response.status_code in [200, 404]

        if response.status_code == 200:
            data = response.json()
            assert "task_id" in data
            assert "status" in data
            print(f"\n  状态: {data.get('status')}")
        else:
            print("\n  任务不存在（预期行为）")

    @pytest.mark.img
    def test_get_image_file(self, base_url, no_auth_headers):
        """GET /img/file - 获取图片文件"""
        # 测试一个不存在的文件，验证接口响应
        response = requests.get(
            f"{base_url}/img/file",
            headers=no_auth_headers,
            params={"path": "test/nonexistent.png"}
        )

        # 文件不存在应返回 404
        if response.status_code == 404:
            print("\n  文件不存在（预期行为）")
        elif response.status_code == 200:
            # 如果文件存在，检查是否返回图片
            content_type = response.headers.get("content-type", "")
            assert "image" in content_type
            print(f"\n  返回图片类型: {content_type}")

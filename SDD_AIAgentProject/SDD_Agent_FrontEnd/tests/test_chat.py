"""
聊天模块接口测试 - 正向测试
接口：
- POST /chat - 流式聊天对话
- POST /chat/title - 生成会话标题
- GET /chat/system-prompt - 获取系统提示词
- POST /chat/system-prompt - 更新系统提示词
"""
import pytest
import requests


class TestChat:
    """聊天接口正向测试"""

    @pytest.mark.chat
    @pytest.mark.smoke
    def test_chat_stream(self, base_url, auth_headers, session_id):
        """POST /chat - 流式聊天对话"""
        response = requests.post(
            f"{base_url}/chat",
            headers=auth_headers,
            json={
                "session_id": session_id,
                "message": "你好，请简短回复"
            },
            stream=True
        )

        assert response.status_code == 200
        assert response.headers.get("content-type", "").startswith("text/event-stream")

        # 读取流式响应
        content = ""
        for chunk in response.iter_content(chunk_size=None, decode_unicode=True):
            if chunk:
                for line in chunk.split("\n\n"):
                    if line.startswith("data:"):
                        content += line[5:]

        assert len(content) > 0
        print(f"\n  AI 回复: {content[:100]}...")

    @pytest.mark.chat
    @pytest.mark.smoke
    def test_chat_with_history(self, base_url, auth_headers, session_id):
        """POST /chat - 带历史记录的对话"""
        history = [
            {"role": "user", "content": "我想做一个游戏"},
            {"role": "assistant", "content": "好的，请问你想做什么类型的游戏？"}
        ]

        response = requests.post(
            f"{base_url}/chat",
            headers=auth_headers,
            json={
                "session_id": session_id,
                "message": "消除类游戏",
                "history": history
            },
            stream=True
        )

        assert response.status_code == 200

    @pytest.mark.chat
    def test_generate_title(self, base_url, auth_headers):
        """POST /chat/title - 生成会话标题"""
        response = requests.post(
            f"{base_url}/chat/title",
            headers=auth_headers,
            json={"message": "我想做一个消除类游戏"}
        )

        assert response.status_code == 200
        data = response.json()
        assert "title" in data
        assert len(data["title"]) > 0
        print(f"\n  生成标题: {data['title']}")

    @pytest.mark.chat
    def test_get_system_prompt(self, base_url, auth_headers):
        """GET /chat/system-prompt - 获取系统提示词"""
        response = requests.get(
            f"{base_url}/chat/system-prompt",
            headers=auth_headers
        )

        assert response.status_code == 200
        data = response.json()
        assert "prompt_content" in data
        print(f"\n  提示词长度: {len(data['prompt_content'])} 字符")

    @pytest.mark.chat
    def test_update_system_prompt(self, base_url, auth_headers):
        """POST /chat/system-prompt - 更新系统提示词"""
        # 先获取原提示词
        get_resp = requests.get(
            f"{base_url}/chat/system-prompt",
            headers=auth_headers
        )
        original_prompt = get_resp.json().get("prompt_content", "")

        # 更新提示词（添加测试标记后还原）
        test_prompt = original_prompt + "\n# TEST_MARKER"
        update_resp = requests.post(
            f"{base_url}/chat/system-prompt",
            headers=auth_headers,
            json={"prompt_content": test_prompt}
        )

        assert update_resp.status_code == 200
        data = update_resp.json()
        assert data.get("success") == True

        # 还原原提示词
        requests.post(
            f"{base_url}/chat/system-prompt",
            headers=auth_headers,
            json={"prompt_content": original_prompt}
        )
        print("\n  提示词更新成功并已还原")

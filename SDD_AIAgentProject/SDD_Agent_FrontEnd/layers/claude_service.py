"""
Claude API 接口调用
文档：https://docs.anthropic.com/en/api/getting-started
模型列表：https://docs.anthropic.com/en/docs/about-claude/models
"""
import platform
import time
import traceback

import anthropic
from anthropic import AsyncAnthropic

import os

CLAUDE_API_KEY = os.environ.get("CLAUDE_API_KEY", "")


class Claude:
    """同步 Claude 客户端"""

    def __init__(self, api_key: str = CLAUDE_API_KEY):
        self.client = anthropic.Anthropic(api_key=api_key)

    def get_completion(self, message: str, model: str = "claude-3-5-haiku-latest",
                       system: str = "", max_tokens: int = 4096, temperature: float = 0.7) -> str:
        """获取单次回复"""
        messages = [{"role": "user", "content": message}]
        response = self.client.messages.create(
            model=model,
            max_tokens=max_tokens,
            system=system,
            messages=messages,
            temperature=temperature,
        )
        return response.content[0].text

    def ask_by_stream(self, message_list: list, model: str = "claude-3-5-haiku-latest",
                      system: str = "", max_tokens: int = 4096, temperature: float = 0.7):
        """
        流式调用
        message_list: [{"role": "user", "content": "..."}]
        """
        start_time = time.time()
        with self.client.messages.stream(
            model=model,
            max_tokens=max_tokens,
            system=system,
            messages=message_list,
            temperature=temperature,
        ) as stream:
            for text in stream.text_stream:
                yield text
        print(f"Streaming completed in {time.time() - start_time:.2f}s")


class AsyncClaude:
    """异步 Claude 客户端"""

    def __init__(self, api_key: str = CLAUDE_API_KEY):
        self.client = AsyncAnthropic(api_key=api_key)

    async def get_completion(self, message_list: list, model: str = "claude-3-5-haiku-latest",
                             system: str = "", max_tokens: int = 4096, temperature: float = 0.7) -> tuple:
        """获取单次回复"""
        result = ""
        usage = None
        try:
            response = await self.client.messages.create(
                model=model,
                max_tokens=max_tokens,
                system=system,
                messages=message_list,
                temperature=temperature,
            )
            result = response.content[0].text
            usage = response.usage
        except Exception as e:
            traceback.print_exc()
        return result, usage

    async def ask_by_stream(self, message_list: list, model: str = "claude-haiku-4-5",
                            system: str = "", max_tokens: int = 4096, temperature: float = 0.7):
        """
        异步流式调用
        message_list: [{"role": "user", "content": "..."}]
        """
        start_time = time.time()
        try:
            async with self.client.messages.stream(
                model=model,
                max_tokens=max_tokens,
                system=system,
                messages=message_list,
                temperature=temperature,
            ) as stream:
                async for text in stream.text_stream:
                    yield text
        except Exception as e:
            print(f"Error during Claude streaming: {e}")
            raise
        finally:
            print(f"Streaming completed in {time.time() - start_time:.2f}s")


# 默认客户端实例
claude_client = AsyncClaude()


if __name__ == "__main__":
    import asyncio

    async def test_stream():
        print("测试异步流式聊天...")
        client = AsyncClaude()
        message_list = [{"role": "user", "content": "你好"}]
        async for chunk in client.ask_by_stream(message_list):
            print(chunk, end="", flush=True)
        print()

    asyncio.run(test_stream())

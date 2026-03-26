"""
GPT API 封装
支持同步和异步调用，流式响应
"""
import os
import json
import traceback
from typing import AsyncGenerator

from openai import OpenAI, AsyncOpenAI

# OpenAI 配置
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
OPENAI_PROJECT = os.environ.get("OPENAI_PROJECT", "proj_Sq9oUdrArfQDY7Y4KGseYzsA")  # Airvana


class ChatGPT:
    """同步 GPT 调用"""

    def __init__(self, project: str = OPENAI_PROJECT, api_key: str = OPENAI_API_KEY):
        self.client = OpenAI(project=project, api_key=api_key)

    def get_completion(self, message_list: list, model: str = "gpt-4o", temperature: float = 0.7) -> tuple:
        """获取 GPT 响应"""
        response = self.client.chat.completions.create(
            model=model,
            messages=message_list,
            temperature=temperature
        )
        return response.choices[0].message.content, response.usage

    def get_json_completion(self, message_list: list, model: str = "gpt-4o-mini", temperature: float = 0) -> tuple:
        """获取 JSON 格式响应"""
        response = self.client.chat.completions.create(
            model=model,
            messages=message_list,
            temperature=temperature,
            response_format={"type": "json_object"}
        )
        return response.choices[0].message.content, response.usage


class AsyncChatGPT:
    """异步 GPT 调用"""

    def __init__(self, project: str = OPENAI_PROJECT, api_key: str = OPENAI_API_KEY):
        self.client = AsyncOpenAI(project=project, api_key=api_key)

    async def get_completion(self, message_list: list, model: str = "gpt-4o", temperature: float = 0.7) -> tuple:
        """获取 GPT 响应"""
        result = ""
        token_use = None
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=message_list,
                temperature=temperature
            )
            result = response.choices[0].message.content
            token_use = response.usage
        except Exception as e:
            traceback.print_exc()
        return result, token_use

    async def get_json_completion(self, message_list: list, model: str = "gpt-4o-mini", temperature: float = 0) -> tuple:
        """获取 JSON 格式响应"""
        result = ""
        token_use = None
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=message_list,
                temperature=temperature,
                response_format={"type": "json_object"}
            )
            result = response.choices[0].message.content
            token_use = response.usage
        except Exception as e:
            traceback.print_exc()
        return result, token_use

    async def stream_completion(self, message_list: list, model: str = "gpt-4o", temperature: float = 0.7) -> AsyncGenerator[str, None]:
        """流式获取 GPT 响应"""
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=message_list,
                temperature=temperature,
                stream=True
            )

            async for chunk in response:
                content = chunk.choices[0].delta.content
                if content:
                    yield content
        except Exception as e:
            print(f"Error during GPT streaming: {e}")
            raise


# 全局实例
gpt = ChatGPT()
async_gpt = AsyncChatGPT()

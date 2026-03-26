"""
Gemini API 图片生成服务
"""
import os

from google import genai
from PIL import Image

# Gemini 配置
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")


class GeminiImageService:
    """Gemini 图片生成服务"""

    def __init__(self, api_key: str = GEMINI_API_KEY):
        self.client = genai.Client(api_key=api_key)
        self.model = "gemini-3-pro-image-preview"

    def generate_image(self, prompt: str, output_path: str) -> bool:
        """
        根据提示词生成图片

        Args:
            prompt: 图片生成提示词
            output_path: 图片保存路径

        Returns:
            生成成功返回 True，失败返回 False
        """
        try:
            response = self.client.models.generate_content(
                model=self.model,
                contents=[prompt],
            )
            for part in response.parts:
                if part.inline_data is not None:
                    image = part.as_image()
                    image.save(output_path)
                    return True
            return False
        except Exception as e:
            print(f"[GeminiService] 图片生成失败: {e}")
            return False


# 默认服务实例
gemini_service = GeminiImageService()

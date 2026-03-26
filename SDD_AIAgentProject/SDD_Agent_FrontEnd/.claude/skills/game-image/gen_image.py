#!/usr/bin/env python3
"""
游戏图片生成脚本
使用 Google Gemini API 生成游戏素材图片

依赖安装: pip install google-genai pillow

使用方式:
    python gen_image.py "图片描述" --save path/to/image.png
    python gen_image.py "图片描述" --save path/to/image.png --transparent  # 自动处理透明背景
"""
import os
import sys
import argparse
from io import BytesIO

try:
    from google import genai
    from google.genai import types
except ImportError:
    print("错误: 请先安装 google-genai")
    print("运行: pip install google-genai")
    sys.exit(1)

try:
    from PIL import Image
except ImportError:
    print("错误: 请先安装 pillow")
    print("运行: pip install pillow")
    sys.exit(1)


# Gemini API 配置
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = "gemini-3-pro-image-preview"

if not GEMINI_API_KEY:
    print("错误: 请设置环境变量 GEMINI_API_KEY")
    print("export GEMINI_API_KEY='your-api-key'")
    sys.exit(1)


def make_background_transparent(image_data: bytes, bg_color: str = "white", tolerance: int = 30) -> bytes:
    """
    将指定颜色的背景变为透明

    Args:
        image_data: 原始图片数据
        bg_color: 背景颜色 ("white", "black", 或 hex 如 "#FFFFFF")
        tolerance: 颜色容差 (0-255)

    Returns:
        处理后的 PNG 图片数据
    """
    img = Image.open(BytesIO(image_data)).convert("RGBA")
    pixels = img.load()
    width, height = img.size

    # 解析背景颜色
    if bg_color == "white":
        target = (255, 255, 255)
    elif bg_color == "black":
        target = (0, 0, 0)
    elif bg_color.startswith("#"):
        hex_color = bg_color.lstrip("#")
        target = tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))
    else:
        target = (255, 255, 255)  # 默认白色

    # 遍历像素，将接近目标颜色的像素变透明
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            # 计算与目标颜色的差异
            diff = abs(r - target[0]) + abs(g - target[1]) + abs(b - target[2])
            if diff <= tolerance * 3:
                pixels[x, y] = (r, g, b, 0)  # 变透明

    # 输出为 PNG
    output = BytesIO()
    img.save(output, format='PNG')
    return output.getvalue()


def generate_image(prompt: str, save_path: str = None, transparent: bool = False) -> dict:
    """
    使用 Gemini 生成图片

    Args:
        prompt: 图片生成提示词
        save_path: 保存图片的路径
        transparent: 是否处理透明背景

    Returns:
        dict: {"success": bool, "save_path": str, "text": str, "error": str}
    """
    client = genai.Client(api_key=GEMINI_API_KEY)

    # 如果需要透明背景，修改提示词要求纯白背景
    if transparent:
        prompt = f"{prompt}，纯白色背景，不要棋盘格背景"

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=[prompt],
        )

        result = {
            "success": False,
            "save_path": None,
            "text": None,
            "error": None,
            "transparent": False
        }

        for part in response.candidates[0].content.parts:
            if part.text is not None:
                result["text"] = part.text
            elif part.inline_data is not None:
                image_data = part.inline_data.data

                # 处理透明背景
                if transparent:
                    try:
                        image_data = make_background_transparent(image_data, "white", tolerance=30)
                        result["transparent"] = True
                    except Exception as e:
                        result["error"] = f"透明处理失败: {e}"

                if save_path:
                    # 确保目录存在
                    save_dir = os.path.dirname(os.path.abspath(save_path))
                    if save_dir:
                        os.makedirs(save_dir, exist_ok=True)
                    # 保存图片
                    with open(save_path, 'wb') as f:
                        f.write(image_data)
                    result["save_path"] = os.path.abspath(save_path)
                result["success"] = True

        return result

    except Exception as e:
        return {
            "success": False,
            "save_path": None,
            "text": None,
            "error": str(e),
            "transparent": False
        }


def main():
    parser = argparse.ArgumentParser(
        description="使用 Gemini 生成游戏图片",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  python gen_image.py "一个蓝色的圆形宝石" --save gem.png
  python gen_image.py "鲨鱼方块图标" --save tile.png --transparent
        """
    )
    parser.add_argument("prompt", help="图片描述")
    parser.add_argument("--save", "-s", dest="save_path", required=True, help="保存路径")
    parser.add_argument("--transparent", "-t", action="store_true", help="处理透明背景（白色变透明）")

    args = parser.parse_args()

    print(f"正在生成图片...")
    print(f"描述: {args.prompt}")
    print(f"保存: {args.save_path}")
    if args.transparent:
        print(f"透明背景: 是")
    print()

    result = generate_image(args.prompt, args.save_path, args.transparent)

    if result["success"]:
        print(f"✓ 生成成功!")
        print(f"  路径: {result['save_path']}")
        if result["transparent"]:
            print(f"  背景: 已透明化")
        if result["text"]:
            print(f"  备注: {result['text']}")
    else:
        print(f"✗ 生成失败: {result['error']}")
        sys.exit(1)


if __name__ == "__main__":
    main()
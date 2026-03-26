#!/usr/bin/env python3
"""
将精灵图集 (atlas.png + atlas.xml) 拆分为单个图片
"""

import os
import xml.etree.ElementTree as ET
from PIL import Image


def split_atlas(xml_path: str, png_path: str, output_dir: str):
    """拆分精灵图集"""

    # 创建输出目录
    os.makedirs(output_dir, exist_ok=True)

    # 解析 XML
    tree = ET.parse(xml_path)
    root = tree.getroot()

    # 加载大图
    atlas = Image.open(png_path)
    print(f"加载精灵图: {atlas.size[0]}x{atlas.size[1]}")

    count = 0
    for sub in root.findall('SubTexture'):
        name = sub.get('name')
        x = int(sub.get('x'))
        y = int(sub.get('y'))
        width = int(sub.get('width'))
        height = int(sub.get('height'))

        # 可选的帧偏移（用于动画精灵）
        frame_x = int(sub.get('frameX', 0))
        frame_y = int(sub.get('frameY', 0))
        frame_width = int(sub.get('frameWidth', width))
        frame_height = int(sub.get('frameHeight', height))

        # 裁剪精灵
        sprite = atlas.crop((x, y, x + width, y + height))

        # 如果有帧偏移，创建完整帧并放置精灵
        if frame_width != width or frame_height != height:
            full_frame = Image.new('RGBA', (frame_width, frame_height), (0, 0, 0, 0))
            full_frame.paste(sprite, (-frame_x, -frame_y))
            sprite = full_frame

        # 处理文件名（将 / 替换为 _，创建子目录）
        safe_name = name.replace('/', '_')
        output_path = os.path.join(output_dir, f"{safe_name}.png")

        # 保存
        sprite.save(output_path)
        count += 1

        if count % 50 == 0:
            print(f"已处理 {count} 个精灵...")

    print(f"\n完成！共拆分 {count} 个精灵到: {output_dir}")


if __name__ == '__main__':
    script_dir = os.path.dirname(os.path.abspath(__file__))

    xml_path = os.path.join(script_dir, 'atlas.xml')
    png_path = os.path.join(script_dir, 'atlas.png')
    output_dir = os.path.join(script_dir, 'sprites')

    split_atlas(xml_path, png_path, output_dir)
#!/usr/bin/env python3
"""
Airvana API 测试运行脚本

使用方法：直接修改下方配置，然后运行此文件
"""
import os

# 切换到项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(PROJECT_ROOT)

# ======================== 配置区域（修改这里） ========================

# 测试模式：选择要运行的测试
# 可选值：
#   "all"        - 运行全部测试
#   "smoke"      - 运行冒烟测试（核心接口）
#   "chat"       - 聊天模块
#   "aiad"       - AI广告配置模块
#   "game"       - 游戏管理模块
#   "img"        - 图片生成模块
#   "file"       - 文件管理模块
#   "game_save"  - 游戏存档模块


def main(test_mode):
    import pytest

    print()
    print("=" * 50)
    print("       Airvana API 测试")
    print("=" * 50)
    print()

    # 构建 pytest 参数
    args = []

    # 根据测试模式选择测试文件
    if test_mode == "all":
        args.append("tests/")
        print("运行: 全部测试")
    elif test_mode == "smoke":
        args.extend(["tests/", "-m", "smoke"])
        print("运行: 冒烟测试")
    elif test_mode in ["chat", "aiad", "game", "img", "file", "game_save"]:
        args.append(f"tests/test_{test_mode}.py")
        print(f"运行: {test_mode} 模块测试")
    else:
        print(f"错误: 未知的测试模式 '{test_mode}'")
        return

    # 添加详细输出
    args.append("-v")

    # 是否生成 HTML 报告

    args.extend(["--html=tests/report.html", "--self-contained-html"])
    print("输出: HTML 报告 (tests/report.html)")

    print()
    print(f"pytest 参数: {args}")
    print()
    print("-" * 50)
    print()

    # 运行测试
    pytest.main(args)


if __name__ == "__main__":
    main("all")

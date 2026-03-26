"""
项目配置文件
"""
import os

# Airvana 认证服务地址
AIRVANA_BASE_URL = os.getenv("AIRVANA_BASE_URL", "http://localhost:8484")

# 聊天历史缓存配置
CHAT_CACHE_MAX_MESSAGES = 50      # 每个会话最多缓存 50 条消息
CHAT_CACHE_CONSOLIDATE_COUNT = 20 # 每次蒸馏弹出的旧消息数

# 头像上传配置
AVATAR_UPLOAD_DIR = "static/avatars"  # 分身头像保存目录
USER_AVATAR_UPLOAD_DIR = "static/user-avatars"  # 用户头像保存目录
AVATAR_MAX_SIZE = 5 * 1024 * 1024  # 头像最大 5MB

# ===== 三层时间蒸馏架构配置 =====

# 每日反思
DAILY_REFLECTION_HOUR = 1  # 每日反思执行小时（1:00 AM）

# 游戏记忆蒸馏配置
GAME_EVENT_DISTILL_THRESHOLD = 50   # 未蒸馏事件达到此数量时触发蒸馏
GAME_EVENT_DISTILL_POP_COUNT = 20   # 每次蒸馏处理的旧事件数
GAME_EVENT_KEEP_RECENT = 30         # 蒸馏时保留最新的事件数（不参与蒸馏）

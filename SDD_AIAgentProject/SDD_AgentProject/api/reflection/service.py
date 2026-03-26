"""
每日反思服务 — 三层时间蒸馏架构
每日 1:00 AM 定时执行，将历史记忆（中期）晋升为长期记忆
"""
import json
import logging
import traceback

from sqlalchemy import select, distinct

import core.database
from core.services import memory as memory_service
from api.memory.models import AvatarHistoricalMemory
from layers.gpt_manage import async_gpt


logger = logging.getLogger(__name__)


# 每日反思 Prompt — 对比历史记忆和长期记忆，判断重复或新增
DAILY_REFLECTION_PROMPT = """你是一个记忆分析专家。请对比以下"历史记忆"（新产生的中期记忆）和"长期记忆"（已有的持久记忆），判断哪些历史记忆与长期记忆重复，哪些是全新的。

## 历史记忆（待处理）
{historical_memories}

## 长期记忆（已有）
{long_term_memories}

## 任务
1. 对于与某条长期记忆含义相同或高度相似的历史记忆，归入 duplicates（重复）
2. 对于全新的、长期记忆中不存在的历史记忆，归入 new_memories（新增）
3. 重复记忆的 add_repeat_count = 所有重复历史记忆的 repeat_count 之和

请以 JSON 格式输出：
```json
{{
    "duplicates": [
        {{"historical_id_list": [1, 3, 7], "long_term_id": 2, "add_repeat_count": 5}}
    ],
    "new_memories": [
        {{"memory": "记忆内容", "importance": 5, "repeat_count": 1}}
    ]
}}
```

注意：
- 每条历史记忆必须且只能归入 duplicates 或 new_memories 其中之一
- 如果没有长期记忆，则所有历史记忆都是 new_memories
- importance 范围 1-10
- duplicates 中的 historical_id_list 可包含多条与同一长期记忆重复的历史记忆 ID
"""


async def run_daily_reflection() -> None:
    """
    每日反思入口 — 查询所有有未反思历史记忆的 (role_id, user_id) 组合，
    串行遍历每组，对比历史记忆与长期记忆，合并重复、插入新增。

    每组使用独立 DB session，单组失败不影响其他组。
    """
    # 1. 查询所有有未反思历史记忆的 DISTINCT (role_id, user_id) 组合
    async with core.database.AsyncSessionLocal() as session:
        result = await session.execute(
            select(
                distinct(AvatarHistoricalMemory.role_id),
                AvatarHistoricalMemory.user_id,
            )
            .where(AvatarHistoricalMemory.is_reflected == False)
            .group_by(
                AvatarHistoricalMemory.role_id,
                AvatarHistoricalMemory.user_id,
            )
        )
        groups = [(row[0], row[1]) for row in result.fetchall()]

    if not groups:
        logger.info("每日反思：没有需要处理的未反思历史记忆")
        return

    logger.info(f"每日反思：共 {len(groups)} 组待处理")

    # 2. 串行遍历每组
    for role_id, user_id in groups:
        try:
            await _process_group(role_id, user_id)
        except Exception:
            logger.error(
                f"每日反思：处理 role_id={role_id}, user_id={user_id} 失败\n"
                f"{traceback.format_exc()}"
            )
            # 单组失败不影响其他组，继续处理


async def _process_group(role_id: str, user_id: str) -> None:
    """
    处理单个 (role_id, user_id) 组的反思流程。

    使用独立 DB session，步骤：
    1. 获取未反思的历史记忆
    2. 获取全部长期记忆
    3. GPT 对比
    4. 处理重复（更新 repeat_count）
    5. 处理新增（插入长期记忆）
    6. 标记历史记忆为已反思
    7. 清空历史记忆缓存、重载长期记忆缓存
    """
    cache_key = f"{role_id}:{user_id}"

    async with core.database.AsyncSessionLocal() as session:
        # 3. 获取该组所有 is_reflected=False 的历史记忆
        historical_memories = await memory_service.get_unreflected_historical_memories(
            session, role_id, user_id
        )
        if not historical_memories:
            return

        # 4. 获取该组全部长期记忆
        long_term_memories = await memory_service.get_all_long_term_memories(
            session, role_id, user_id
        )

        # 5. 构建 prompt 发送给 GPT
        historical_text = "\n".join(
            f"- [ID={m.get('id', '?')}] {m.get('memory', '')}（重要性：{m.get('importance', 5)}，"
            f"出现{m.get('repeat_count', 1)}次）"
            for m in historical_memories
        )
        long_term_text = "\n".join(
            f"- [ID={m.get('id', '?')}] {m.get('memory', '')}（重要性：{m.get('importance', 5)}，"
            f"出现{m.get('repeat_count', 1)}次）"
            for m in long_term_memories
        ) if long_term_memories else "（无）"

        prompt = DAILY_REFLECTION_PROMPT.format(
            historical_memories=historical_text,
            long_term_memories=long_term_text,
        )
        messages = [{"role": "user", "content": prompt}]

        result_str, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
        gpt_result = json.loads(result_str)

        # 6. 处理重复：对每个 duplicate，累加长期记忆的 repeat_count
        duplicates = gpt_result.get("duplicates", [])
        for dup in duplicates:
            long_term_id = dup["long_term_id"]
            add_count = dup["add_repeat_count"]
            await memory_service.update_long_term_memory_repeat_count(
                session, long_term_id, add_count
            )

        # 7. 处理新增：批量插入长期记忆
        new_memories = gpt_result.get("new_memories", [])
        if new_memories:
            await memory_service.save_long_term_memories_batch(
                session, role_id, user_id, new_memories
            )

        # 8. 标记已处理的历史记忆为 is_reflected=True
        historical_ids = [m["id"] for m in historical_memories]
        await memory_service.mark_historical_memories_reflected(session, historical_ids)

        # 9. 清空该组的历史记忆缓存，重载长期记忆缓存
        memory_service._historical_cache.invalidate(cache_key)
        memory_service._long_term_cache.invalidate(cache_key)

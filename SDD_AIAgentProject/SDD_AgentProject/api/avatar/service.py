"""
分身画像服务
负责生成和更新分身画像（模块特有逻辑）
"""
import asyncio
import json
import traceback
import uuid

import arrow
from sqlalchemy import select, update, delete
from sqlalchemy.ext.asyncio import AsyncSession

from api.avatar.models import AvatarCreation, AvatarProfile
from core.services.avatar import get_avatar, update_avatar_profile
from layers.gpt_manage import async_gpt

# 当前画像版本
AVATAR_VERSION = "V1.0"

# 大五人格预期的 key
BIG_FIVE_KEYS = {"O", "C", "E", "A", "N"}


# 大五人格生成 Prompt
BIG_FIVE_PROMPT = """你是一个心理学专家，请根据以下用户描述，分析其大五人格特质（Big Five Personality）。

用户描述：
{description}

请以 JSON 格式输出，包含以下五个维度：
- O (Openness): 开放性 - 对新经验的开放程度
- C (Conscientiousness): 尽责性 - 自律、组织性、可靠性
- E (Extraversion): 外向性 - 社交活力、积极情绪
- A (Agreeableness): 宜人性 - 合作、信任、同理心
- N (Neuroticism): 神经质 - 情绪不稳定性、焦虑倾向

每个维度包含：
- score: 1-100 的分数
- desc: 简短描述（20字以内）

输出格式：
```json
{{
    "O": {{"score": 75, "desc": "喜欢探索新事物"}},
    "C": {{"score": 80, "desc": "做事有条理"}},
    "E": {{"score": 60, "desc": "适度社交"}},
    "A": {{"score": 70, "desc": "乐于助人"}},
    "N": {{"score": 30, "desc": "情绪稳定"}}
}}
```
"""

# Schwartz 价值观生成 Prompt
SCHWARTZ_VALUES_PROMPT = """你是一个心理学专家，请根据以下用户描述，分析其 Schwartz 价值观（Schwartz Values）。

用户描述：
{description}

请以 JSON 格式输出，包含以下十个价值观维度：
1. self_direction: 自主 - 独立思考和行动
2. stimulation: 刺激 - 追求新奇和挑战
3. hedonism: 享乐 - 追求愉悦和感官满足
4. achievement: 成就 - 追求个人成功
5. power: 权力 - 追求社会地位和控制
6. security: 安全 - 追求稳定和安全
7. conformity: 遵从 - 遵守社会规范
8. tradition: 传统 - 尊重文化传统
9. benevolence: 仁慈 - 关心亲近的人
10. universalism: 普世 - 关心所有人和自然

每个维度包含：
- score: 1-100 的分数
- desc: 简短描述（20字以内）

输出格式：
```json
{{
    "self_direction": {{"score": 80, "desc": "重视独立思考"}},
    "stimulation": {{"score": 60, "desc": "适度追求新鲜感"}},
    ...
}}
```
"""

# 基础信息提取 Prompt
BASIC_INFO_PROMPT = """你是一个信息提取专家，请从以下用户描述中提取基础信息。

用户描述：
{description}

请以 JSON 格式输出，提取以下字段（如果无法确定则填 null）：
- name: 姓名
- gender: 性别（男/女/其他）
- birthdate: 出生日期（YYYY-MM-DD 格式）
- country: 国家
- address: 地址
- language: 使用语言
- education: 教育背景
- occupation: 职业
- core_values: 核心价值观（简短描述）
- interests: 兴趣爱好（逗号分隔）
- speaking_style: 说话风格（简短描述此人的语气、用词习惯、句式特点）
- catchphrases: 口头禅（逗号分隔，此人常挂在嘴边的话）

输出格式：
```json
{{
    "name": "张三",
    "gender": "男",
    "birthdate": "1990-01-15",
    "country": "中国",
    "address": "北京市",
    "language": "中文、英文",
    "education": "本科",
    "occupation": "软件工程师",
    "core_values": "追求技术卓越，注重工作生活平衡",
    "interests": "编程、阅读、健身",
    "speaking_style": "语气温和理性，喜欢用技术类比解释事物",
    "catchphrases": "有意思,让我想想,本质上来说"
}}
```
"""

# 对话示例生成 Prompt
EXAMPLE_DIALOGUES_PROMPT = """你是一个角色扮演专家，请根据以下用户描述，生成该角色的对话示例。

用户描述：
{description}

请以 JSON 数组格式输出 5 组对话示例，每组包含 user（用户说的话）和 assistant（角色的回复）。
要求：
- 对话要体现角色的性格特点、说话风格和口头禅
- 涵盖日常闲聊、专业话题、情感交流等不同场景
- 角色回复要有个性，不能太模板化

输出格式：
```json
[
    {{"user": "你平时喜欢做什么？", "assistant": "我比较喜欢写代码和看技术书籍，有意思的项目能让我废寝忘食。"}},
    {{"user": "工作压力大吗？", "assistant": "本质上来说，压力是有的，但合理安排时间就好。"}}
]
```
"""


async def create_avatar(session: AsyncSession, user_id: str, description: str) -> dict:
    """
    创建分身角色（支持一个用户创建多个角色）

    Args:
        session: 数据库会话
        user_id: 用户 ID
        description: 用户输入的描述

    Returns:
        创建结果
    """
    role_id = str(uuid.uuid4())

    creation = AvatarCreation(
        user_id=user_id,
        role_id=role_id,
        version=AVATAR_VERSION,
        description=description,
        status="generating"
    )
    session.add(creation)
    await session.commit()

    return {"role_id": role_id, "status": "generating", "message": "画像生成中"}


async def generate_avatar_profile(session: AsyncSession, role_id: str) -> bool:
    """
    生成分身画像的详细内容

    Args:
        session: 数据库会话
        role_id: 角色唯一标识

    Returns:
        是否成功
    """
    result = await session.execute(
        select(AvatarCreation).where(AvatarCreation.role_id == role_id)
    )
    creation = result.scalar_one_or_none()
    if not creation or not creation.description:
        return False

    description = creation.description

    try:
        # 并行生成四个部分
        basic_info, big_five, schwartz_values, example_dialogues = await asyncio.gather(
            _generate_basic_info(description),
            _generate_big_five(description),
            _generate_schwartz_values(description),
            _generate_example_dialogues(description),
        )

        # 校验 GPT 结果有效性
        big_five_valid = (
            isinstance(big_five, dict)
            and big_five
            and BIG_FIVE_KEYS.issubset(big_five.keys())
        )
        schwartz_valid = isinstance(schwartz_values, dict) and schwartz_values

        status = "completed" if big_five_valid and schwartz_valid else "failed"

        if status == "completed":
            # 构建画像数据
            profile_data = {
                "role_id": role_id,
                "big_five": big_five if big_five_valid else None,
                "schwartz_values": schwartz_values if schwartz_valid else None,
            }

            # 合并基础信息
            if basic_info:
                for key in ["name", "gender", "country", "address", "language",
                            "education", "occupation", "core_values", "interests",
                            "speaking_style", "catchphrases"]:
                    if basic_info.get(key):
                        profile_data[key] = basic_info[key]
                if basic_info.get("birthdate"):
                    try:
                        profile_data["birthdate"] = arrow.get(
                            basic_info["birthdate"], "YYYY-MM-DD"
                        ).date()
                    except (ValueError, arrow.parser.ParserError):
                        pass

            # 合并对话示例
            if isinstance(example_dialogues, list) and example_dialogues:
                profile_data["example_dialogues"] = example_dialogues

            # 创建 AvatarProfile 记录
            profile = AvatarProfile(**profile_data)
            session.add(profile)

        # 更新 creation 状态
        await session.execute(
            update(AvatarCreation)
            .where(AvatarCreation.role_id == role_id)
            .values(status=status, updated_at=arrow.now().datetime)
        )
        await session.commit()
        return status == "completed"

    except Exception as e:
        traceback.print_exc()
        await session.rollback()
        try:
            await session.execute(
                update(AvatarCreation)
                .where(AvatarCreation.role_id == role_id)
                .values(status="failed")
            )
            await session.commit()
        except Exception:
            await session.rollback()
        return False


async def regenerate_avatar_profile(session: AsyncSession, role_id: str) -> bool:
    """
    重新生成画像：删除旧 profile 后复用 generate_avatar_profile 重新生成

    Args:
        session: 数据库会话
        role_id: 角色唯一标识

    Returns:
        是否成功
    """
    # 删除旧 profile（如果存在）
    await session.execute(
        delete(AvatarProfile).where(AvatarProfile.role_id == role_id)
    )
    await session.commit()

    # 复用完整生成逻辑
    return await generate_avatar_profile(session, role_id)


async def list_user_avatars(session: AsyncSession, user_id: str) -> list[dict]:
    """
    获取用户的所有角色列表

    Args:
        session: 数据库会话
        user_id: 用户 ID

    Returns:
        角色列表
    """
    result = await session.execute(
        select(AvatarCreation)
        .where(AvatarCreation.user_id == user_id)
        .where(AvatarCreation.status != "deleted")
        .order_by(AvatarCreation.created_at.desc())
    )
    creations = result.scalars().all()
    return [c.to_dict() for c in creations]


async def delete_avatar(session: AsyncSession, role_id: str) -> bool:
    """
    软删除分身（标记 status 为 deleted）

    Args:
        session: 数据库会话
        role_id: 角色唯一标识

    Returns:
        是否成功
    """
    result = await session.execute(
        select(AvatarCreation).where(AvatarCreation.role_id == role_id)
    )
    creation = result.scalar_one_or_none()
    if not creation:
        return False
    if creation.status == "deleted":
        return False

    creation.status = "deleted"
    creation.updated_at = arrow.now().datetime
    await session.commit()
    return True


async def _generate_basic_info(description: str) -> dict:
    """生成基础信息"""
    prompt = BASIC_INFO_PROMPT.format(description=description)
    messages = [{"role": "user", "content": prompt}]
    result, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
    try:
        return json.loads(result)
    except json.JSONDecodeError:
        return {}


async def _generate_big_five(description: str) -> dict:
    """生成大五人格"""
    prompt = BIG_FIVE_PROMPT.format(description=description)
    messages = [{"role": "user", "content": prompt}]
    result, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
    try:
        return json.loads(result)
    except json.JSONDecodeError:
        return {}


async def _generate_schwartz_values(description: str) -> dict:
    """生成 Schwartz 价值观"""
    prompt = SCHWARTZ_VALUES_PROMPT.format(description=description)
    messages = [{"role": "user", "content": prompt}]
    result, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
    try:
        return json.loads(result)
    except json.JSONDecodeError:
        return {}


async def _generate_example_dialogues(description: str) -> list:
    """生成对话示例"""
    prompt = EXAMPLE_DIALOGUES_PROMPT.format(description=description)
    messages = [{"role": "user", "content": prompt}]
    result, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
    try:
        return json.loads(result)
    except json.JSONDecodeError:
        return []

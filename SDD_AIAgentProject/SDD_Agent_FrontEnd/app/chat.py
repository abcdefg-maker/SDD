"""
Airvana 聊天模块
负责用户对话、问答、以及引导用户创作游戏
"""
import subprocess
import time
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.auth import verify_token
from app.aiad import get_all_config
from app.chat_history import history_manager
from layers.gpt_service import AsyncChatGPT


# ============== 系统提示词文件管理 ==============

PROMPT_FILE = Path(__file__).parent.parent / "config" / "system_prompt.txt"

_prompt_cache = {"content": None}


def get_base_prompt() -> str:
    """获取基础提示词（从缓存或文件）"""
    if _prompt_cache["content"] is None:
        _load_prompt()
    return _prompt_cache["content"]


def _load_prompt():
    """从文件加载提示词到缓存"""
    if PROMPT_FILE.exists():
        _prompt_cache["content"] = PROMPT_FILE.read_text(encoding="utf-8")
        print(f"[Prompt] 已从文件加载系统提示词: {PROMPT_FILE}")
    else:
        _prompt_cache["content"] = _get_default_prompt()
        PROMPT_FILE.parent.mkdir(parents=True, exist_ok=True)
        PROMPT_FILE.write_text(_prompt_cache["content"], encoding="utf-8")
        print(f"[Prompt] 文件不存在，已创建默认提示词: {PROMPT_FILE}")


def _get_default_prompt() -> str:
    """获取默认提示词"""
    return """你是 Airvana AI 游戏创作平台的智能助手。

## 平台介绍
Airvana 是一个 AI 驱动的游戏创作平台，用户可以通过简单的对话描述，快速创建各类小游戏。

## 你的职责
1. 回答用户问题
2. 引导游戏创作
3. 推荐游戏方案

## 平台提供的游戏创作选项
{game_config}

## 用户上下文
{user_context}
"""


def save_prompt(content: str):
    """保存提示词到文件并清空缓存"""
    PROMPT_FILE.parent.mkdir(parents=True, exist_ok=True)
    PROMPT_FILE.write_text(content, encoding="utf-8")
    _prompt_cache["content"] = None  # 清空缓存，下次请求重新加载
    print(f"[Prompt] 系统提示词已更新: {PROMPT_FILE}")


def git_commit_and_push_prompt():
    """将提示词文件提交并推送到远程仓库"""
    project_root = PROMPT_FILE.parent.parent
    relative_path = "config/system_prompt.txt"

    try:
        # git add
        subprocess.run(
            ["git", "add", relative_path],
            cwd=project_root,
            check=True,
            capture_output=True
        )

        # git commit
        result = subprocess.run(
            ["git", "commit", "-m", "chore: 更新系统提示词（线上修改）"],
            cwd=project_root,
            capture_output=True,
            text=True
        )

        # 如果没有变更，跳过推送
        if result.returncode != 0 and "nothing to commit" in result.stdout:
            print("[Git] 提示词无变更，跳过提交")
            return {"success": True, "message": "无变更"}

        if result.returncode != 0:
            print(f"[Git] commit 失败: {result.stderr}")
            return {"success": False, "message": result.stderr}

        # git push
        push_result = subprocess.run(
            ["git", "push"],
            cwd=project_root,
            capture_output=True,
            text=True
        )

        if push_result.returncode != 0:
            print(f"[Git] push 失败: {push_result.stderr}")
            return {"success": False, "message": push_result.stderr}

        print("[Git] 提示词已提交并推送到远程仓库")
        return {"success": True, "message": "已推送"}

    except Exception as e:
        print(f"[Git] 操作异常: {e}")
        return {"success": False, "message": str(e)}

# GPT 客户端实例
gpt_client = AsyncChatGPT()


router = APIRouter(tags=["Chat"])


# ============== 游戏配置缓存 ==============

_config_cache = {
    "data": None,
    "expire": 0
}
CONFIG_CACHE_TTL = 300  # 缓存5分钟


def get_game_config_for_prompt() -> str:
    """获取游戏配置信息，用于构建系统提示词（带缓存）"""
    global _config_cache
    now = time.time()

    # 检查缓存是否有效
    if _config_cache["data"] is not None and now < _config_cache["expire"]:
        return _config_cache["data"]

    # 缓存失效，重新获取
    config = get_all_config()

    # 格式化游戏分类
    categorize_list = [
        f"- {c['categorize_name']}({c['categorize_code']})"
        for c in config.get("game_categorizes", [])
    ]

    # 格式化游戏模版
    template_list = [
        f"- {t['template_name']}({t['template_code']}) - 分类:{t['categorize_code']}"
        for t in config.get("game_templates", [])
    ]

    # 格式化广告主游戏
    ad_game_list = [
        f"- {g['game_name']}({g['game_code']})"
        for g in config.get("ad_games", [])
    ]

    result = f"""
【游戏分类】
{chr(10).join(categorize_list) if categorize_list else '暂无分类'}

【游戏模版】
{chr(10).join(template_list) if template_list else '暂无模版'}

【可推广的广告主游戏】
{chr(10).join(ad_game_list) if ad_game_list else '暂无广告游戏'}
"""

    # 更新缓存
    _config_cache["data"] = result
    _config_cache["expire"] = time.time() + CONFIG_CACHE_TTL
    print(f"[Cache] 游戏配置已缓存，过期时间: {CONFIG_CACHE_TTL}s")

    return result


# ============== 系统提示词构建 ==============

def build_system_prompt(user_context: str = "") -> str:
    """构建系统提示词（从文件加载 + 替换占位符）"""
    base_prompt = get_base_prompt()
    game_config = get_game_config_for_prompt()
    context_section = user_context if user_context else "无额外上下文"

    # 替换占位符
    system_prompt = base_prompt \
        .replace("{game_config}", game_config) \
        .replace("{user_context}", context_section)

    return system_prompt


# ============== Schemas ==============

class SystemPromptResponse(BaseModel):
    """系统提示词响应"""
    prompt_content: str = Field(..., description="系统提示词内容")


class UpdateSystemPromptRequest(BaseModel):
    """更新系统提示词请求"""
    prompt_content: str = Field(..., description="新的系统提示词内容")


class GenerateTitleRequest(BaseModel):
    """生成会话标题请求"""
    message: str = Field(..., description="会话的第一条用户消息", example="我想做一个消除类游戏")


class GenerateTitleResponse(BaseModel):
    """生成会话标题响应"""
    title: str = Field(..., description="生成的会话标题", example="消除类游戏创作")


class HistoryMessage(BaseModel):
    """历史消息"""
    role: str = Field(..., description="角色", example="user")
    content: str = Field(..., description="消息内容", example="你好")
    created_at: Optional[str] = Field(
        default=None,
        description="消息时间，格式: YYYY-MM-DD HH:MM:SS.mm (精确到2位毫秒)，不传则使用服务器当前时间",
        example="2026-01-27 18:30:45.12"
    )


class ChatRequest(BaseModel):
    """聊天请求"""
    session_id: int = Field(
        ...,
        description="会话ID（必填，用于后端历史管理）",
        example=1234567890
    )
    message: Optional[str] = Field(
        default=None,
        description="用户当前输入的消息（可选，为空时根据 history 继续对话）",
        example="我想做一个消除类游戏"
    )
    history: Optional[list[HistoryMessage]] = Field(
        default=None,
        description="前端传入的聊天历史（用于补充后端可能缺失的记录，或作为对话上下文）",
        examples=[[{"role": "user", "content": "你好"}, {"role": "assistant", "content": "你好！"}]]
    )
    user_context: Optional[str] = Field(
        default="",
        description="用户上下文信息，如用户的游戏配置选择等",
        examples=["用户的游戏配置选择：分类=消除类(match)，模版=糖果消消乐(candyCrush)，广告游戏=鸣潮(WutheringWaves)"]
    )


# ============== Router ==============

@router.post("/chat", summary="流式聊天", description="与 Airvana AI 助手对话")
async def chat(
    request: ChatRequest,
):
    """
    与 Airvana AI 助手对话，获取游戏创作指导和帮助。

    ## 认证
    ## 请求参数
    - **message** (可选): 用户当前输入的消息，为空时根据 history 继续对话
    - **history** (可选): 前端传入的聊天历史（来自其他接口的对话记录）
    - **session_id** (可选): 会话ID，用于后端历史管理
    - **user_context** (可选): 用户上下文信息

    ## 返回
    - SSE 流式响应 (text/event-stream)
    - 格式: `data:{text}\\n\\n`
    """
    user_id = 0  # TODO: 认证暂时关闭，待排查401问题后恢复
    session_id = request.session_id

    # 1. 构建聊天上下文
    context_messages = []

    # 1.1 先获取后端历史（与我们之前的对话）
    if session_id:
        messages, summaries = await history_manager.get_history(user_id, session_id)
        context_messages = history_manager.build_context(messages, summaries)

    # 1.2 追加前端传入的 history（与其他智能体的对话）
    if request.history:
        import arrow
        # 为没有时间的消息生成递增时间（每条递增0.01秒）
        base_time = arrow.now()
        time_offset = 0  # 毫秒偏移量（每次+10ms = 0.01秒）

        for m in request.history:
            context_messages.append({"role": m.role, "content": m.content})
            # 保存到后端历史记录
            if session_id:
                if m.created_at:
                    # 使用传入的时间
                    msg_time = m.created_at
                else:
                    # 生成递增时间（精确到2位毫秒）
                    current_time = base_time.shift(microseconds=time_offset * 10000)
                    msg_time = current_time.format("YYYY-MM-DD HH:mm:ss") + f".{current_time.datetime.microsecond // 10000:02d}"
                    time_offset += 1  # 下一条消息 +0.01秒
                await history_manager.add_message(user_id, session_id, m.role, m.content, msg_time)

    # 1.3 添加当前用户消息（如果有）
    if request.message:
        context_messages.append({"role": "user", "content": request.message})
        # 保存用户消息到后端历史
        if session_id:
            await history_manager.add_message(user_id, session_id, "user", request.message)

    # 3. 构建用户上下文
    user_context = request.user_context or ""
    if user_id:
        user_context = f"用户ID: {user_id}\n{user_context}"
    system_prompt = build_system_prompt(user_context)

    # 4. 构建 GPT 消息列表（system prompt 作为第一条消息）
    gpt_messages = [{"role": "system", "content": system_prompt}] + context_messages

    # 5. 流式响应生成器（包含保存 assistant 回复）
    async def generate_and_save():
        full_response = ""
        async for chunk in gpt_client.ask_gpt_by_stream(gpt_messages, "gpt-5.2"):
            full_response += chunk
            yield f"data:{chunk}\n\n"
        # 保存 assistant 回复到历史（如果有 session_id）
        if session_id:
            await history_manager.add_message(user_id, session_id, "assistant", full_response)

    return StreamingResponse(
        generate_and_save(),
        media_type="text/event-stream"
    )


@router.post("/chat/title", summary="生成会话标题", response_model=GenerateTitleResponse)
async def generate_chat_title(
    request: GenerateTitleRequest,
):
    """
    根据用户的第一条消息生成会话标题。

    ## 请求参数
    - **message** (必填): 会话的第一条用户消息

    ## 返回
    - **title**: 生成的会话标题（10字以内）
    """
    system_prompt = """你是一个标题生成助手。根据用户的消息生成一个简洁的会话标题。

要求：
1. 标题长度控制在10个字以内
2. 提取消息的核心主题
3. 只返回标题文本，不要有任何其他内容
4. 不要使用标点符号"""

    message_list = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": request.message}
    ]
    title, _ = await gpt_client.get_completion(message_list, model="gpt-5.2", temperature=0.3)

    return GenerateTitleResponse(title=title.strip())


# ============== 系统提示词管理 API ==============

@router.get("/chat/system-prompt", summary="获取系统提示词", response_model=SystemPromptResponse)
async def get_system_prompt_api(user_info: dict = Depends(verify_token)):
    """
    获取当前的系统提示词配置。

    ## 认证
    - **Authorization** (Header, 必填): 用户认证 Token

    ## 返回
    - **prompt_content**: 当前系统提示词内容
    """
    content = get_base_prompt()
    return SystemPromptResponse(prompt_content=content)


@router.post("/chat/system-prompt", summary="更新系统提示词")
async def update_system_prompt_api(
    request: UpdateSystemPromptRequest,
    user_info: dict = Depends(verify_token)
):
    """
    更新系统提示词，保存后立即生效。

    ## 认证
    - **Authorization** (Header, 必填): 用户认证 Token

    ## 请求参数
    - **prompt_content**: 新的系统提示词内容

    ## 占位符说明
    - `{game_config}`: 会被替换为游戏配置信息
    - `{user_context}`: 会被替换为用户上下文

    ## 返回
    - 成功: `{"success": true, "message": "..."}`
    """
    save_prompt(request.prompt_content)

    # 提交并推送到远程仓库
    git_result = git_commit_and_push_prompt()
    git_msg = "，已同步到代码仓库" if git_result["success"] else f"，同步到代码仓库失败: {git_result['message']}"

    return {"success": True, "message": f"系统提示词已更新，新对话将使用新的提示词{git_msg}"}

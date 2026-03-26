"""
SDD 任务面板业务逻辑
纯文件系统操作，无数据库依赖
元信息解析基于 YAML frontmatter（--- 分隔）
"""
import os
import re
from pathlib import Path

import yaml
from fastapi import HTTPException

from api.task.schemas import TaskCardItem, TaskDetailResponse

# tasks/ 根目录（项目根）
TASKS_ROOT = Path(__file__).resolve().parent.parent.parent / "tasks"

# 状态 ↔ 目录映射
STATUS_DIR_MAP = {
    "checking": "checking",
    "pending": "",  # 根目录
    "running": "running",
    "success": "success",
    "failed": "failed",
}

# 合法文件名正则
SAFE_FILENAME_RE = re.compile(r"^[\w\-]+\.md$")

# PATCH 端点允许更新的动态字段白名单
UPDATABLE_FIELDS = {
    "current_phase",
    "started_at",
    "finished_at",
    "execution_time",
    "test_result",
    "progress",
}


def _get_status_dir(status: str) -> Path:
    """获取状态对应的目录路径"""
    subdir = STATUS_DIR_MAP.get(status)
    if subdir is None:
        raise HTTPException(status_code=400, detail=f"无效状态: {status}")
    if subdir:
        return TASKS_ROOT / subdir
    return TASKS_ROOT


def _validate_filename(filename: str) -> None:
    """校验文件名安全性"""
    if not SAFE_FILENAME_RE.match(filename):
        raise HTTPException(status_code=400, detail="无效文件名")
    if ".." in filename:
        raise HTTPException(status_code=400, detail="非法路径")


def _find_task_file(filename: str) -> tuple[Path, str]:
    """搜索 5 个目录定位文件，返回 (path, status)"""
    _validate_filename(filename)
    for status, subdir in STATUS_DIR_MAP.items():
        dir_path = TASKS_ROOT / subdir if subdir else TASKS_ROOT
        file_path = dir_path / filename
        if file_path.is_file():
            return file_path, status
    raise HTTPException(status_code=404, detail=f"任务文件不存在: {filename}")


def _parse_frontmatter(content: str) -> tuple[dict, str]:
    """分离 YAML frontmatter 和正文 body。

    返回 (frontmatter_dict, body_str)。
    对无 frontmatter 的旧格式文件优雅降级：返回空 dict + 原始 content 作为 body，
    从 body 中提取 title 放入返回的 dict（不放，由调用方处理 title fallback）。
    """
    # 检测 YAML frontmatter: 文件以 --- 开头，后面有第二个 ---
    if not content.startswith("---"):
        return {}, content

    # 找到第二个 --- 的位置（跳过第一行的 ---）
    second_sep = content.find("---", 3)
    if second_sep == -1:
        # 只有一个 ---，不是有效 frontmatter
        return {}, content

    yaml_text = content[3:second_sep].strip()
    # body 从第二个 --- 之后开始（跳过换行符）
    body = content[second_sep + 3:]
    if body.startswith("\n"):
        body = body[1:]

    try:
        frontmatter = yaml.safe_load(yaml_text)
    except yaml.YAMLError:
        return {}, content

    if not isinstance(frontmatter, dict):
        return {}, content

    return frontmatter, body


def _extract_title_from_body(body: str) -> str:
    """从 Markdown body 中提取 # 标题的纯文本"""
    match = re.search(r"^#\s+(.+)$", body, re.MULTILINE)
    if not match:
        return "未命名任务"
    raw = match.group(1)
    return re.sub(r"<[^>]+>", "", raw).strip()


def _count_checkboxes(content: str) -> str:
    """统计 - [x] 和 - [ ] 数量，返回 'done/total' 格式字符串"""
    done = len(re.findall(r"- \[x\]", content, re.IGNORECASE))
    total = done + len(re.findall(r"- \[ \]", content))
    return f"{done}/{total}"


def _update_frontmatter(content: str, updates: dict) -> str:
    """读取现有 frontmatter → 合并 updates → yaml.dump 写回，保留 body 不变。

    如果文件无 frontmatter，则创建新的 frontmatter 块。
    """
    frontmatter, body = _parse_frontmatter(content)
    frontmatter.update(updates)
    yaml_text = yaml.dump(
        frontmatter,
        allow_unicode=True,
        default_flow_style=False,
        sort_keys=False,
    )
    # 拼接: --- + yaml + --- + body
    return f"---\n{yaml_text}---\n{body}"


def _resolve_progress(frontmatter: dict, body: str) -> str | None:
    """确定 progress 值：frontmatter 有 progress 用 frontmatter，否则从 body checkbox 统计"""
    fm_progress = frontmatter.get("progress")
    if fm_progress is not None:
        return str(fm_progress)
    # fallback: 从 body checkbox 统计
    return _count_checkboxes(body)


def _scan_dir_tasks(status: str) -> list[TaskCardItem]:
    """扫描指定状态目录下的任务文件"""
    dir_path = _get_status_dir(status)
    if not dir_path.exists():
        return []
    tasks = []
    for f in dir_path.iterdir():
        if not f.is_file() or f.suffix != ".md":
            continue
        content = f.read_text(encoding="utf-8")
        frontmatter, body = _parse_frontmatter(content)

        # title: 优先 frontmatter，fallback 从 body 提取
        title = frontmatter.get("title") or _extract_title_from_body(body)

        # progress: 优先 frontmatter，fallback 从 body checkbox 统计
        progress = _resolve_progress(frontmatter, body)

        tasks.append(TaskCardItem(
            filename=f.name,
            title=title,
            status=status,
            type=frontmatter.get("type"),
            source=frontmatter.get("source"),
            deploy=frontmatter.get("deploy", False),
            related_docs=frontmatter.get("related_docs") or [],
            created_at=frontmatter.get("created_at"),
            create_duration=frontmatter.get("create_duration"),
            current_phase=frontmatter.get("current_phase"),
            started_at=frontmatter.get("started_at"),
            finished_at=frontmatter.get("finished_at"),
            execution_time=frontmatter.get("execution_time"),
            test_result=frontmatter.get("test_result"),
            progress=progress,
        ))
    return tasks


def list_all_tasks() -> list[TaskCardItem]:
    """扫描 5 个目录的 .md 文件，按 created_at 降序"""
    all_tasks = []
    for status in STATUS_DIR_MAP:
        all_tasks.extend(_scan_dir_tasks(status))
    # 按创建时间降序（无时间的排最后）
    all_tasks.sort(key=lambda t: t.created_at or "", reverse=True)
    return all_tasks


def get_task_detail(filename: str) -> TaskDetailResponse:
    """获取单个任务详情"""
    file_path, status = _find_task_file(filename)
    content = file_path.read_text(encoding="utf-8")
    frontmatter, body = _parse_frontmatter(content)

    # title: 优先 frontmatter，fallback 从 body 提取
    title = frontmatter.get("title") or _extract_title_from_body(body)

    # progress: 优先 frontmatter，fallback 从 body checkbox 统计
    progress = _resolve_progress(frontmatter, body)

    return TaskDetailResponse(
        filename=filename,
        status=status,
        title=title,
        content=content,
        metadata=frontmatter,
        progress=progress,
    )


def update_task_metadata(filename: str, updates: dict) -> dict:
    """定位文件 → 校验白名单 → 调用 _update_frontmatter → 写回磁盘 → 返回更新后的 frontmatter。

    仅允许更新 UPDATABLE_FIELDS 中的动态字段。
    """
    # 白名单校验
    invalid_fields = set(updates.keys()) - UPDATABLE_FIELDS
    if invalid_fields:
        raise HTTPException(
            status_code=400,
            detail=f"不允许更新的字段: {', '.join(sorted(invalid_fields))}",
        )

    file_path, _ = _find_task_file(filename)
    content = file_path.read_text(encoding="utf-8")
    new_content = _update_frontmatter(content, updates)
    file_path.write_text(new_content, encoding="utf-8")

    # 返回更新后的完整 frontmatter
    updated_frontmatter, _ = _parse_frontmatter(new_content)
    return updated_frontmatter


def update_task_content(filename: str, content: str) -> None:
    """写回文件内容"""
    file_path, _ = _find_task_file(filename)
    file_path.write_text(content, encoding="utf-8")


def move_task(filename: str, target_status: str) -> str:
    """跨目录移动文件，返回新状态"""
    if target_status not in STATUS_DIR_MAP:
        raise HTTPException(status_code=400, detail=f"无效目标状态: {target_status}")
    file_path, current_status = _find_task_file(filename)
    if current_status == target_status:
        return target_status
    target_dir = _get_status_dir(target_status)
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / filename
    if target_path.exists():
        raise HTTPException(status_code=409, detail=f"目标目录已存在同名文件: {filename}")
    os.rename(str(file_path), str(target_path))
    return target_status


def trigger_task_run(filename: str) -> str:
    """验证 pending 状态，移到 running/"""
    _, current_status = _find_task_file(filename)
    if current_status != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"只有待执行(pending)状态的任务可以触发执行，当前状态: {current_status}",
        )
    return move_task(filename, "running")

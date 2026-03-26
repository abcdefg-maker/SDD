"""
SDD 任务面板请求/响应模型
"""
from pydantic import BaseModel


class TaskCardItem(BaseModel):
    filename: str
    title: str
    status: str                          # 由目录决定
    type: str | None = None
    source: str | None = None
    deploy: bool = False
    related_docs: list[str] = []
    created_at: str | None = None
    create_duration: str | None = None
    current_phase: str | None = None
    started_at: str | None = None
    finished_at: str | None = None
    execution_time: str | None = None
    test_result: str | None = None
    progress: str | None = None          # "5/8"


class TaskListResponse(BaseModel):
    tasks: list[TaskCardItem]


class TaskDetailResponse(BaseModel):
    filename: str
    status: str
    title: str
    content: str                         # 原始 Markdown（含 frontmatter）
    metadata: dict                       # frontmatter 解析后的完整 dict
    progress: str | None = None          # "5/8"


class UpdateTaskRequest(BaseModel):
    content: str


class UpdateMetadataRequest(BaseModel):
    updates: dict                        # 要更新的字段键值对（仅限动态字段白名单）


class MoveTaskRequest(BaseModel):
    target_status: str  # checking / pending / running / success / failed


class TriggerRunRequest(BaseModel):
    filename: str

"""
SDD 任务面板路由（6 个端点）
"""
from fastapi import APIRouter, Depends

from core.deps import get_current_user, UserInfo
from api.task.schemas import (
    TaskListResponse,
    TaskDetailResponse,
    UpdateTaskRequest,
    UpdateMetadataRequest,
    MoveTaskRequest,
    TriggerRunRequest,
)
from api.task import service as task_service

router = APIRouter(prefix="/task", tags=["Task"])


@router.get("/list", response_model=TaskListResponse)
async def list_tasks(
    current_user: UserInfo = Depends(get_current_user),
):
    """列出所有任务卡片"""
    tasks = task_service.list_all_tasks()
    return TaskListResponse(tasks=tasks)


@router.get("/{filename}", response_model=TaskDetailResponse)
async def get_task(
    filename: str,
    current_user: UserInfo = Depends(get_current_user),
):
    """获取单个任务详情"""
    return task_service.get_task_detail(filename)


@router.put("/{filename}")
async def update_task(
    filename: str,
    request: UpdateTaskRequest,
    current_user: UserInfo = Depends(get_current_user),
):
    """更新任务文件内容"""
    task_service.update_task_content(filename, request.content)
    return {"success": True, "message": "更新成功"}


@router.patch("/{filename:path}/metadata")
async def update_metadata(
    filename: str,
    request: UpdateMetadataRequest,
    current_user: UserInfo = Depends(get_current_user),
):
    """局部更新任务元信息（仅限动态字段白名单）"""
    metadata = task_service.update_task_metadata(filename, request.updates)
    return {"success": True, "metadata": metadata}


@router.post("/{filename}/move")
async def move_task(
    filename: str,
    request: MoveTaskRequest,
    current_user: UserInfo = Depends(get_current_user),
):
    """移动任务到目标状态目录"""
    new_status = task_service.move_task(filename, request.target_status)
    return {"success": True, "status": new_status}


@router.post("/trigger-run")
async def trigger_run(
    request: TriggerRunRequest,
    current_user: UserInfo = Depends(get_current_user),
):
    """标记任务为 running"""
    new_status = task_service.trigger_task_run(request.filename)
    return {"success": True, "status": new_status}

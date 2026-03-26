"""
图片生成模块
提供基于 Gemini API 的图片生成接口
"""
import os
import uuid
import threading
from typing import Optional, Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from layers.gemini_service import gemini_service

router = APIRouter(prefix="/img", tags=["Image"])

# 项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 提示词文件存储目录
PROMPTS_ROOT = os.path.join(PROJECT_ROOT, "prompts")

# 任务状态存储（内存）
tasks: dict[str, dict] = {}
# 正在生成的文件路径集合（防止重复生成）
generating_files: set[str] = set()


# ============== Schemas ==============

class ImageGenerateRequest(BaseModel):
    """图片生成请求"""
    path: str = Field(..., description="提示词文件路径（相对于 prompts 目录）", example="test.txt")


class ImageGenerateResponse(BaseModel):
    """图片生成响应"""
    task_id: str = Field(..., description="任务 ID")
    status: Literal["processing", "completed", "failed"] = Field(..., description="任务状态")
    message: str = Field(..., description="状态消息")


class ImageStatusResponse(BaseModel):
    """任务状态响应"""
    task_id: str = Field(..., description="任务 ID")
    status: Literal["processing", "completed", "failed"] = Field(..., description="任务状态")
    message: str = Field(..., description="状态消息")
    image_path: Optional[str] = Field(None, description="生成的图片路径（完成时）")


# ============== Helper Functions ==============

def safe_path(rel_path: str) -> str | None:
    """
    验证路径安全性，返回绝对路径或 None

    Args:
        rel_path: 相对路径

    Returns:
        安全的绝对路径，或 None（如果路径不安全）
    """
    # 移除开头的斜杠
    rel_path = rel_path.lstrip("/")
    full_path = os.path.normpath(os.path.join(PROMPTS_ROOT, rel_path))
    # 确保路径在 PROMPTS_ROOT 内
    if not full_path.startswith(os.path.normpath(PROMPTS_ROOT)):
        return None
    return full_path


def generate_image_task(task_id: str, prompt: str, output_path: str, prompt_path: str):
    """
    后台执行图片生成任务

    Args:
        task_id: 任务 ID
        prompt: 提示词内容
        output_path: 图片输出路径
        prompt_path: 提示词文件路径（用于释放锁）
    """
    try:
        success = gemini_service.generate_image(prompt, output_path)
        if success:
            # 计算相对路径
            rel_output_path = os.path.relpath(output_path, PROMPTS_ROOT)
            tasks[task_id] = {
                "status": "completed",
                "message": "图片生成成功",
                "image_path": rel_output_path
            }
            print(f"[ImgTask] {task_id} 生成成功: {rel_output_path}")
        else:
            tasks[task_id] = {
                "status": "failed",
                "message": "图片生成失败：未返回图片数据"
            }
            print(f"[ImgTask] {task_id} 生成失败：无图片数据")
    except Exception as e:
        tasks[task_id] = {
            "status": "failed",
            "message": f"图片生成失败：{str(e)}"
        }
        print(f"[ImgTask] {task_id} 生成异常: {e}")
    finally:
        # 释放生成锁
        generating_files.discard(prompt_path)


# ============== Router ==============

@router.post("/generate", summary="生成图片", description="从提示词文件生成图片", response_model=ImageGenerateResponse)
async def generate_image(request: ImageGenerateRequest):
    """
    从提示词文件生成图片

    - **path**: 提示词文件路径（相对于 prompts 目录），例如 "test.txt"

    返回任务 ID，可通过 /img/status/{task_id} 查询生成状态
    """
    # 验证路径安全性
    prompt_path = safe_path(request.path)
    if not prompt_path:
        raise HTTPException(status_code=400, detail="无效的文件路径")

    # 检查文件是否存在
    if not os.path.isfile(prompt_path):
        raise HTTPException(status_code=404, detail="提示词文件不存在")

    # 检查是否正在生成
    if prompt_path in generating_files:
        raise HTTPException(status_code=409, detail="该文件正在生成中，请稍后再试")

    # 读取提示词
    try:
        with open(prompt_path, "r", encoding="utf-8") as f:
            prompt = f.read().strip()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取提示词文件失败：{str(e)}")

    if not prompt:
        raise HTTPException(status_code=400, detail="提示词文件内容为空")

    # 生成任务 ID
    task_id = str(uuid.uuid4())

    # 计算输出路径（与提示词同名，但扩展名改为 .png）
    base_name = os.path.splitext(os.path.basename(prompt_path))[0]
    output_dir = os.path.dirname(prompt_path)
    output_path = os.path.join(output_dir, f"{base_name}.png")

    # 标记为正在生成
    generating_files.add(prompt_path)

    # 初始化任务状态
    tasks[task_id] = {
        "status": "processing",
        "message": "图片生成中..."
    }

    # 启动后台线程执行生成
    thread = threading.Thread(
        target=generate_image_task,
        args=(task_id, prompt, output_path, prompt_path)
    )
    thread.start()

    return ImageGenerateResponse(
        task_id=task_id,
        status="processing",
        message="图片生成任务已提交"
    )


@router.get("/status/{task_id}", summary="查询生成状态", description="查询图片生成任务状态", response_model=ImageStatusResponse)
async def get_status(task_id: str):
    """
    查询图片生成任务状态

    - **task_id**: 生成任务的 ID

    返回任务当前状态和结果
    """
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="任务不存在")

    task = tasks[task_id]
    return ImageStatusResponse(
        task_id=task_id,
        status=task["status"],
        message=task["message"],
        image_path=task.get("image_path")
    )


@router.get("/file", summary="获取图片", description="获取生成的图片文件")
async def get_file(path: str):
    """
    获取生成的图片文件

    - **path**: 图片文件路径（相对于 prompts 目录），例如 "test.png"

    返回图片文件
    """
    # 验证路径安全性
    file_path = safe_path(path)
    if not file_path:
        raise HTTPException(status_code=400, detail="无效的文件路径")

    # 检查文件是否存在
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="图片文件不存在")

    # 检查是否为图片文件
    ext = os.path.splitext(file_path)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg", ".gif", ".webp"]:
        raise HTTPException(status_code=400, detail="不是有效的图片文件")

    # 确定 MIME 类型
    mime_types = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".webp": "image/webp"
    }
    media_type = mime_types.get(ext, "application/octet-stream")

    return FileResponse(file_path, media_type=media_type)

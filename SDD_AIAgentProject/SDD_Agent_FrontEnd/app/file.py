"""
文件管理模块
提供提示词文件和目录的管理接口
"""
import os
from typing import Optional, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

# 导入图片生成模块的 generating_files 集合，用于判断文件是否正在生成
from app.img import generating_files

router = APIRouter(prefix="/file", tags=["File"])

# 项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 提示词文件存储目录
PROMPTS_ROOT = os.path.join(PROJECT_ROOT, "prompts")


# ============== Schemas ==============

class FileNode(BaseModel):
    """文件树节点"""
    name: str = Field(..., description="文件/文件夹名称")
    type: Literal["file", "folder"] = Field(..., description="类型：file 或 folder")
    path: str = Field(..., description="相对路径")
    children: Optional[list["FileNode"]] = Field(None, description="子节点（仅文件夹有）")


class FileSaveRequest(BaseModel):
    """保存文件请求"""
    path: str = Field(..., description="文件路径（相对于 prompts 目录）", example="test.txt")
    content: str = Field(..., description="文件内容")


class FileCreateRequest(BaseModel):
    """创建文件/文件夹请求"""
    parent_path: str = Field("", description="父目录路径（相对于 prompts 目录），空字符串表示根目录")
    name: str = Field(..., description="文件/文件夹名称", example="new_prompt")
    type: Literal["file", "folder"] = Field(..., description="类型：file 或 folder")


class FileDeleteRequest(BaseModel):
    """删除文件/文件夹请求"""
    path: str = Field(..., description="文件/文件夹路径（相对于 prompts 目录）")
    type: Literal["file", "folder"] = Field(..., description="类型：file 或 folder")


class FileRenameRequest(BaseModel):
    """重命名请求"""
    path: str = Field(..., description="原文件/文件夹路径（相对于 prompts 目录）")
    new_name: str = Field(..., description="新名称")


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
    # 空路径表示根目录
    if not rel_path:
        return PROMPTS_ROOT
    full_path = os.path.normpath(os.path.join(PROMPTS_ROOT, rel_path))
    # 确保路径在 PROMPTS_ROOT 内
    if not full_path.startswith(os.path.normpath(PROMPTS_ROOT)):
        return None
    return full_path


def build_file_tree(dir_path: str, rel_prefix: str = "") -> list[dict]:
    """
    构建文件树

    Args:
        dir_path: 目录绝对路径
        rel_prefix: 相对路径前缀

    Returns:
        文件树节点列表
    """
    result = []
    try:
        entries = sorted(os.listdir(dir_path))
    except PermissionError:
        return result

    # 获取当前目录下所有文件名（用于检查是否有对应图片）
    all_files = set(entries)

    # 分离文件夹和文件
    folders = []
    files = []

    for entry in entries:
        # 跳过隐藏文件
        if entry.startswith("."):
            continue

        full_path = os.path.join(dir_path, entry)
        rel_path = os.path.join(rel_prefix, entry) if rel_prefix else entry

        if os.path.isdir(full_path):
            folders.append({
                "name": entry,
                "type": "folder",
                "path": rel_path,
                "children": build_file_tree(full_path, rel_path)
            })
        else:
            ext = os.path.splitext(entry)[1].lower()
            base_name = os.path.splitext(entry)[0]

            if ext in [".png", ".jpg", ".jpeg", ".gif", ".webp"]:
                # 图片文件
                files.append({
                    "name": entry,
                    "type": "image",
                    "path": rel_path
                })
            elif ext == ".txt":
                # 文本文件 - 检查是否有对应图片和是否正在生成
                has_image = any(
                    f"{base_name}{img_ext}" in all_files
                    for img_ext in [".png", ".jpg", ".jpeg", ".gif", ".webp"]
                )
                is_generating = full_path in generating_files
                files.append({
                    "name": entry,
                    "type": "text",
                    "path": rel_path,
                    "has_image": has_image,
                    "is_generating": is_generating
                })

    # 文件夹在前，文件在后
    result.extend(folders)
    result.extend(files)

    return result


# ============== Router ==============

@router.get("/tree", summary="获取目录树", description="获取 prompts 目录的文件树结构")
async def get_tree():
    """
    获取 prompts 目录的文件树结构

    返回树形结构，包含所有文件夹和文件（.txt 和图片文件）
    """
    # 确保目录存在
    if not os.path.exists(PROMPTS_ROOT):
        os.makedirs(PROMPTS_ROOT, exist_ok=True)

    tree = build_file_tree(PROMPTS_ROOT)
    return {"tree": tree}


@router.get("/content", summary="获取文件内容", description="获取指定文件的内容")
async def get_content(path: str):
    """
    获取指定文件的内容

    - **path**: 文件路径（相对于 prompts 目录），例如 "test.txt"

    返回文件内容（仅支持 .txt 文件）
    """
    # 验证路径安全性
    file_path = safe_path(path)
    if not file_path:
        raise HTTPException(status_code=400, detail="无效的文件路径")

    # 检查文件是否存在
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="文件不存在")

    # 只允许读取 .txt 文件
    if not file_path.endswith(".txt"):
        raise HTTPException(status_code=400, detail="只支持读取 .txt 文件")

    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        return {"path": path, "content": content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取文件失败：{str(e)}")


@router.post("/save", summary="保存文件", description="保存文件内容")
async def save_file(request: FileSaveRequest):
    """
    保存文件内容

    - **path**: 文件路径（相对于 prompts 目录）
    - **content**: 文件内容

    仅支持 .txt 文件
    """
    # 验证路径安全性
    file_path = safe_path(request.path)
    if not file_path:
        raise HTTPException(status_code=400, detail="无效的文件路径")

    # 只允许保存 .txt 文件
    if not file_path.endswith(".txt"):
        raise HTTPException(status_code=400, detail="只支持保存 .txt 文件")

    # 检查文件是否存在
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="文件不存在")

    try:
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(request.content)
        return {"message": "保存成功", "path": request.path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存文件失败：{str(e)}")


@router.post("/create", summary="创建文件/文件夹", description="在指定目录下创建新的文件或文件夹")
async def create_file(request: FileCreateRequest):
    """
    创建文件或文件夹

    - **parent_path**: 父目录路径（相对于 prompts 目录），空字符串表示根目录
    - **name**: 文件/文件夹名称（文件会自动添加 .txt 扩展名）
    - **type**: 类型（file 或 folder）
    """
    # 验证父目录路径安全性
    parent_full_path = safe_path(request.parent_path)
    if not parent_full_path:
        raise HTTPException(status_code=400, detail="无效的父目录路径")

    # 确保父目录存在
    if not os.path.isdir(parent_full_path):
        raise HTTPException(status_code=404, detail="父目录不存在")

    # 验证名称
    name = request.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="名称不能为空")
    if "/" in name or "\\" in name:
        raise HTTPException(status_code=400, detail="名称不能包含路径分隔符")

    # 创建文件/文件夹
    if request.type == "file":
        # 文件自动添加 .txt 扩展名
        if not name.endswith(".txt"):
            name = f"{name}.txt"
        new_path = os.path.join(parent_full_path, name)

        if os.path.exists(new_path):
            raise HTTPException(status_code=409, detail="文件已存在")

        try:
            with open(new_path, "w", encoding="utf-8") as f:
                f.write("")
            rel_path = os.path.relpath(new_path, PROMPTS_ROOT)
            return {"message": "创建成功", "path": rel_path, "type": "file"}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"创建文件失败：{str(e)}")
    else:
        new_path = os.path.join(parent_full_path, name)

        if os.path.exists(new_path):
            raise HTTPException(status_code=409, detail="文件夹已存在")

        try:
            os.makedirs(new_path)
            rel_path = os.path.relpath(new_path, PROMPTS_ROOT)
            return {"message": "创建成功", "path": rel_path, "type": "folder"}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"创建文件夹失败：{str(e)}")


@router.post("/delete", summary="删除文件/文件夹", description="删除指定的文件或文件夹")
async def delete_file(request: FileDeleteRequest):
    """
    删除文件或文件夹

    - **path**: 文件/文件夹路径（相对于 prompts 目录）
    - **type**: 类型（file 或 folder）

    注意：删除文件夹会递归删除其下所有内容
    """
    # 验证路径安全性
    full_path = safe_path(request.path)
    if not full_path:
        raise HTTPException(status_code=400, detail="无效的路径")

    # 不允许删除根目录
    if full_path == PROMPTS_ROOT:
        raise HTTPException(status_code=400, detail="不能删除根目录")

    if request.type == "file":
        if not os.path.isfile(full_path):
            raise HTTPException(status_code=404, detail="文件不存在")
        try:
            os.remove(full_path)
            return {"message": "删除成功", "path": request.path}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"删除文件失败：{str(e)}")
    else:
        if not os.path.isdir(full_path):
            raise HTTPException(status_code=404, detail="文件夹不存在")
        try:
            import shutil
            shutil.rmtree(full_path)
            return {"message": "删除成功", "path": request.path}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"删除文件夹失败：{str(e)}")


@router.post("/rename", summary="重命名", description="重命名文件或文件夹")
async def rename_file(request: FileRenameRequest):
    """
    重命名文件或文件夹

    - **path**: 原文件/文件夹路径（相对于 prompts 目录）
    - **new_name**: 新名称（文件会保持原扩展名）
    """
    # 验证路径安全性
    full_path = safe_path(request.path)
    if not full_path:
        raise HTTPException(status_code=400, detail="无效的路径")

    # 不允许重命名根目录
    if full_path == PROMPTS_ROOT:
        raise HTTPException(status_code=400, detail="不能重命名根目录")

    # 检查原路径是否存在
    if not os.path.exists(full_path):
        raise HTTPException(status_code=404, detail="文件/文件夹不存在")

    # 验证新名称
    new_name = request.new_name.strip()
    if not new_name:
        raise HTTPException(status_code=400, detail="新名称不能为空")
    if "/" in new_name or "\\" in new_name:
        raise HTTPException(status_code=400, detail="名称不能包含路径分隔符")

    # 如果是文件，保持原扩展名
    if os.path.isfile(full_path):
        old_ext = os.path.splitext(full_path)[1]
        if not new_name.endswith(old_ext):
            new_name = f"{new_name}{old_ext}"

    # 计算新路径
    parent_dir = os.path.dirname(full_path)
    new_path = os.path.join(parent_dir, new_name)

    # 检查新路径是否已存在
    if os.path.exists(new_path):
        raise HTTPException(status_code=409, detail="目标名称已存在")

    try:
        os.rename(full_path, new_path)
        new_rel_path = os.path.relpath(new_path, PROMPTS_ROOT)
        return {"message": "重命名成功", "old_path": request.path, "new_path": new_rel_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"重命名失败：{str(e)}")


class FileMoveRequest(BaseModel):
    """移动文件/文件夹请求"""
    source_path: str = Field(..., description="源文件/文件夹路径")
    target_folder: str = Field(..., description="目标文件夹路径，空字符串表示根目录")


@router.post("/move", summary="移动文件/文件夹", description="将文件或文件夹移动到另一个目录")
async def move_file(request: FileMoveRequest):
    """
    移动文件或文件夹到另一个目录

    - **source_path**: 源文件/文件夹路径（相对于 prompts 目录）
    - **target_folder**: 目标文件夹路径（相对于 prompts 目录），空字符串表示根目录
    """
    import shutil

    # 验证源路径
    source_full_path = safe_path(request.source_path)
    if not source_full_path:
        raise HTTPException(status_code=400, detail="无效的源路径")

    if not os.path.exists(source_full_path):
        raise HTTPException(status_code=404, detail="源文件/文件夹不存在")

    # 验证目标路径
    target_folder_path = safe_path(request.target_folder)
    if not target_folder_path:
        raise HTTPException(status_code=400, detail="无效的目标路径")

    if not os.path.isdir(target_folder_path):
        raise HTTPException(status_code=400, detail="目标必须是文件夹")

    # 获取源文件/文件夹名称
    source_name = os.path.basename(source_full_path)
    new_path = os.path.join(target_folder_path, source_name)

    # 检查目标是否已存在
    if os.path.exists(new_path):
        raise HTTPException(status_code=409, detail="目标位置已存在同名文件/文件夹")

    # 不能移动到自身或其子目录
    if os.path.isdir(source_full_path):
        if target_folder_path.startswith(source_full_path):
            raise HTTPException(status_code=400, detail="不能将文件夹移动到其自身或子目录中")

    try:
        shutil.move(source_full_path, new_path)
        new_rel_path = os.path.relpath(new_path, PROMPTS_ROOT)
        return {
            "message": "移动成功",
            "old_path": request.source_path,
            "new_path": new_rel_path
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"移动失败：{str(e)}")


class GitCommitRequest(BaseModel):
    """Git 提交请求"""
    message: str = Field(default="", description="提交信息，为空则自动生成")


@router.post("/commit", summary="提交变动", description="将 prompts 目录的变动提交到 Git 并推送到远程仓库")
async def git_commit(request: GitCommitRequest = GitCommitRequest()):
    """
    将 prompts 目录的变动提交到 Git 并推送到远程仓库

    - **message**: 提交信息（可选，为空则自动生成）

    执行步骤：
    1. git add prompts/
    2. git commit -m "message"
    3. git push
    """
    import subprocess
    from datetime import datetime

    # 切换到项目根目录
    os.chdir(PROJECT_ROOT)

    try:
        # 1. 检查是否有变动
        status_result = subprocess.run(
            ["git", "status", "--porcelain", "prompts/"],
            capture_output=True,
            text=True,
            cwd=PROJECT_ROOT
        )

        if not status_result.stdout.strip():
            return {
                "success": True,
                "message": "没有需要提交的变动",
                "has_changes": False
            }

        # 获取变动文件列表
        changed_files = [line.strip() for line in status_result.stdout.strip().split('\n') if line.strip()]

        # 2. Git add
        add_result = subprocess.run(
            ["git", "add", "prompts/"],
            capture_output=True,
            text=True,
            cwd=PROJECT_ROOT
        )
        if add_result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"git add 失败：{add_result.stderr}")

        # 3. Git commit
        commit_message = request.message if request.message else f"Update prompts - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
        commit_result = subprocess.run(
            ["git", "commit", "-m", commit_message],
            capture_output=True,
            text=True,
            cwd=PROJECT_ROOT
        )
        if commit_result.returncode != 0:
            # 如果没有变动需要提交
            if "nothing to commit" in commit_result.stdout or "nothing to commit" in commit_result.stderr:
                return {
                    "success": True,
                    "message": "没有需要提交的变动",
                    "has_changes": False
                }
            raise HTTPException(status_code=500, detail=f"git commit 失败：{commit_result.stderr}")

        # 4. Git push
        push_result = subprocess.run(
            ["git", "push"],
            capture_output=True,
            text=True,
            cwd=PROJECT_ROOT
        )
        if push_result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"git push 失败：{push_result.stderr}")

        return {
            "success": True,
            "message": f"提交成功：{commit_message}",
            "has_changes": True,
            "changed_files": changed_files,
            "commit_message": commit_message
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Git 操作失败：{str(e)}")

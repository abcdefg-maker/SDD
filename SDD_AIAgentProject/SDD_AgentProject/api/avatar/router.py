"""
分身画像路由（8 个端点）
"""
import os

import arrow
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config.settings import AVATAR_UPLOAD_DIR, AVATAR_MAX_SIZE
from core.database import get_db_session
from core.deps import get_current_user, UserInfo, verify_role_owner
from core.services.avatar import get_avatar, update_avatar_profile
from api.avatar.models import AvatarCreation
from api.avatar.schemas import (
    CreateAvatarRequest, CreateAvatarResponse,
    UpdateAvatarRequest,
    RegenerateAvatarRequest, RegenerateAvatarResponse,
    MemoryItemResponse, AvatarMemoriesResponse,
)
from core.services import memory as memory_service
from api.avatar import service as avatar_service

router = APIRouter(prefix="/avatar", tags=["Avatar"])

ALLOWED_AVATAR_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


@router.post("/create", response_model=CreateAvatarResponse)
async def create_avatar(
    request: CreateAvatarRequest,
    background_tasks: BackgroundTasks,
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    创建分身画像（需登录）

    - **description**: 分身描述
    """
    result = await avatar_service.create_avatar(
        session, str(current_user.id), request.description
    )

    # 后台生成画像
    if result["status"] == "generating":
        background_tasks.add_task(
            _generate_avatar_background,
            result["role_id"],
            request.description
        )

    return result


async def _generate_avatar_background(role_id: str, description: str):
    """后台生成画像"""
    from core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        await avatar_service.generate_avatar_profile(session, role_id)


@router.get("/list")
async def list_avatars(
    current_user: UserInfo = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    获取当前用户的所有角色列表（需登录）
    """
    avatars = await avatar_service.list_user_avatars(session, str(current_user.id))
    return {"avatars": avatars}


@router.get("/{role_id}/memories", response_model=AvatarMemoriesResponse)
async def get_avatar_memories(
    owner: tuple = Depends(verify_role_owner),
):
    """
    获取分身的长期记忆和历史记忆（需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    - 返回长期记忆（全部）和历史记忆（未反思的）
    """
    role_id, current_user, session = owner

    long_term_raw = await memory_service.get_all_long_term_memories(
        session, role_id, str(current_user.id)
    )
    historical_raw = await memory_service.get_unreflected_historical_memories(
        session, role_id, str(current_user.id)
    )

    long_term = [MemoryItemResponse(**{
        "id": m["id"],
        "memory": m["memory"],
        "importance": m["importance"],
        "repeat_count": m["repeat_count"],
        "created_at": m.get("created_at"),
        "updated_at": m.get("updated_at"),
    }) for m in long_term_raw]

    historical = [MemoryItemResponse(**{
        "id": m["id"],
        "memory": m["memory"],
        "importance": m["importance"],
        "repeat_count": m["repeat_count"],
        "created_at": m.get("created_at"),
        "updated_at": m.get("updated_at"),
    }) for m in historical_raw]

    return AvatarMemoriesResponse(long_term=long_term, historical=historical)


@router.get("/{role_id}")
async def get_avatar_endpoint(
    owner: tuple = Depends(verify_role_owner),
):
    """
    获取分身画像（需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    """
    role_id, current_user, session = owner
    avatar = await get_avatar(session, role_id)
    if not avatar:
        raise HTTPException(status_code=404, detail="分身不存在")
    return avatar


@router.put("/{role_id}")
async def update_avatar(
    request: UpdateAvatarRequest,
    owner: tuple = Depends(verify_role_owner),
):
    """
    更新分身画像基础信息（需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    """
    role_id, current_user, session = owner
    updates = {k: v for k, v in request.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="没有需要更新的字段")

    # birthdate 字符串转 date
    if "birthdate" in updates:
        try:
            updates["birthdate"] = arrow.get(updates["birthdate"], "YYYY-MM-DD").date()
        except (ValueError, arrow.parser.ParserError):
            raise HTTPException(status_code=400, detail="birthdate 格式错误，需要 YYYY-MM-DD")

    success = await update_avatar_profile(session, role_id, updates)
    if not success:
        raise HTTPException(status_code=404, detail="分身不存在")
    return {"success": True, "message": "更新成功"}


@router.delete("/{role_id}")
async def delete_avatar_endpoint(
    owner: tuple = Depends(verify_role_owner),
):
    """
    删除分身（软删除，需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    """
    role_id, current_user, session = owner
    success = await avatar_service.delete_avatar(session, role_id)
    if not success:
        raise HTTPException(status_code=404, detail="分身不存在")
    return {"success": True, "message": "删除成功"}


@router.post("/{role_id}/upload-avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    owner: tuple = Depends(verify_role_owner),
):
    """
    上传分身头像（需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    - **file**: 图片文件（jpg/png/webp，最大 5MB）
    """
    role_id, current_user, session = owner
    # 校验文件格式
    ext = (file.filename or "").rsplit(".", 1)[-1].lower() if file.filename else ""
    if ext not in ALLOWED_AVATAR_EXTENSIONS:
        raise HTTPException(status_code=400, detail="仅支持 jpg/png/webp 格式")

    # 校验文件大小
    content = await file.read()
    if len(content) > AVATAR_MAX_SIZE:
        raise HTTPException(status_code=400, detail="文件大小不能超过 5MB")

    # 保存文件
    filename = f"{role_id}.{ext}"
    filepath = os.path.join(AVATAR_UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(content)

    # 更新数据库
    avatar_url = f"/static/avatars/{filename}"
    success = await update_avatar_profile(session, role_id, {"avatar_url": avatar_url})
    if not success:
        raise HTTPException(status_code=404, detail="分身不存在")

    return {"success": True, "avatar_url": avatar_url}


@router.post("/{role_id}/regenerate", response_model=RegenerateAvatarResponse)
async def regenerate_avatar(
    request: RegenerateAvatarRequest,
    background_tasks: BackgroundTasks,
    owner: tuple = Depends(verify_role_owner),
):
    """
    重新生成画像（需登录 + 归属校验）

    - **role_id**: 角色唯一标识
    - **description**: 可选，传入则覆盖原描述
    """
    role_id, current_user, session = owner

    # 查当前状态
    result = await session.execute(
        select(AvatarCreation).where(AvatarCreation.role_id == role_id)
    )
    creation = result.scalar_one_or_none()
    if not creation:
        raise HTTPException(status_code=404, detail="分身不存在")
    if creation.status == "generating":
        raise HTTPException(status_code=400, detail="正在生成中，请稍后再试")

    # 可选覆盖 description
    if request.description:
        creation.description = request.description
    creation.status = "generating"
    await session.commit()

    # 后台重新生成
    background_tasks.add_task(_regenerate_avatar_background, role_id)

    return {"role_id": role_id, "status": "generating", "message": "画像重新生成中"}


async def _regenerate_avatar_background(role_id: str):
    """后台重新生成画像"""
    from core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        await avatar_service.regenerate_avatar_profile(session, role_id)

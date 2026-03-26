"""
认证路由：注册、登录、获取当前用户、上传头像、修改资料、修改密码、重置密码
"""
import os

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession

from models.base import get_db_session
from .models import User
from .deps import get_current_user
from . import service as auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])

# 头像上传配置
USER_AVATAR_UPLOAD_DIR = "static/user-avatars"
AVATAR_MAX_SIZE = 5 * 1024 * 1024  # 5MB


# ========== Request/Response Models ==========

class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UpdateProfileRequest(BaseModel):
    username: str | None = None
    email: EmailStr | None = None


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    new_password: str


class TokenResponse(BaseModel):
    user: dict
    token: str


class UserInfoResponse(BaseModel):
    user: dict


# ========== API Endpoints ==========

@router.post("/register", response_model=TokenResponse)
async def register(
    request: RegisterRequest,
    session: AsyncSession = Depends(get_db_session),
):
    """
    用户注册

    - **username**: 用户名（唯一）
    - **email**: 邮箱（唯一）
    - **password**: 密码
    """
    try:
        result = await auth_service.register_user(
            session, request.username, request.email, request.password
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return result


@router.post("/login", response_model=TokenResponse)
async def login(
    request: LoginRequest,
    session: AsyncSession = Depends(get_db_session),
):
    """
    用户登录（支持用户名或邮箱）

    - **username**: 用户名或邮箱
    - **password**: 密码
    """
    try:
        result = await auth_service.login_user(
            session, request.username, request.password
        )
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    return result


@router.get("/me", response_model=UserInfoResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
):
    """获取当前登录用户信息"""
    return {"user": current_user.to_dict()}


ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


@router.post("/upload-avatar")
async def upload_user_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    上传用户头像（需登录）

    - **file**: 图片文件（jpg/png/webp，最大 5MB）
    """
    ext = (file.filename or "").rsplit(".", 1)[-1].lower() if file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="仅支持 jpg/png/webp 格式")

    content = await file.read()
    if len(content) > AVATAR_MAX_SIZE:
        raise HTTPException(status_code=400, detail="文件大小不能超过 5MB")

    filename = f"user_{current_user.id}.{ext}"
    filepath = os.path.join(USER_AVATAR_UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(content)

    avatar_url = f"/static/user-avatars/{filename}"
    user_dict = await auth_service.update_user_avatar(session, current_user.id, avatar_url)

    return {"success": True, "avatar_url": avatar_url, "user": user_dict}


@router.put("/profile", response_model=UserInfoResponse)
async def update_profile(
    request: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    更新用户资料（需登录）

    - **username**: 新用户名（可选）
    - **email**: 新邮箱（可选）
    """
    try:
        user_dict = await auth_service.update_user_profile(
            session, current_user.id,
            username=request.username, email=request.email,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"user": user_dict}


@router.put("/password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
):
    """
    修改密码（需登录，验证旧密码）

    - **old_password**: 当前密码
    - **new_password**: 新密码
    """
    try:
        await auth_service.change_password(
            session, current_user.id, request.old_password, request.new_password,
        )
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    return {"success": True, "message": "密码修改成功，请重新登录"}


@router.post("/reset-password")
async def reset_password(
    request: ResetPasswordRequest,
    session: AsyncSession = Depends(get_db_session),
):
    """
    通过邮箱重置密码（无需登录）

    - **email**: 注册邮箱
    - **new_password**: 新密码
    """
    try:
        await auth_service.reset_password_by_email(
            session, request.email, request.new_password,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"success": True, "message": "密码重置成功"}

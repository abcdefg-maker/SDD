"""
分身画像请求/响应模型
"""
from typing import Optional, List

from pydantic import BaseModel


# ===== 记忆查询响应 =====


class MemoryItemResponse(BaseModel):
    """单条记忆响应（过滤掉 role_id, user_id, is_reflected 等内部字段）"""
    id: int
    memory: str
    importance: int
    repeat_count: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class AvatarMemoriesResponse(BaseModel):
    """分身记忆查询响应"""
    long_term: List[MemoryItemResponse]
    historical: List[MemoryItemResponse]


class CreateAvatarRequest(BaseModel):
    description: str


class CreateAvatarResponse(BaseModel):
    role_id: str
    status: str
    message: str


class RegenerateAvatarRequest(BaseModel):
    description: Optional[str] = None


class RegenerateAvatarResponse(BaseModel):
    role_id: str
    status: str
    message: str


class UpdateAvatarRequest(BaseModel):
    name: Optional[str] = None
    gender: Optional[str] = None
    birthdate: Optional[str] = None
    country: Optional[str] = None
    address: Optional[str] = None
    language: Optional[str] = None
    education: Optional[str] = None
    occupation: Optional[str] = None
    core_values: Optional[str] = None
    interests: Optional[str] = None
    description: Optional[str] = None
    big_five: Optional[dict] = None
    schwartz_values: Optional[dict] = None
    speaking_style: Optional[str] = None
    catchphrases: Optional[str] = None
    example_dialogues: Optional[List[dict]] = None

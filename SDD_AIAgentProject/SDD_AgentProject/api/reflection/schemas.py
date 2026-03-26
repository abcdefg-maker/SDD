"""
反思请求模型
"""
from pydantic import BaseModel


class ReflectRequest(BaseModel):
    role_id: str

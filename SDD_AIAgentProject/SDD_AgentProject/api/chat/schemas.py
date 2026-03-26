"""
聊天请求模型
"""
from pydantic import BaseModel


class ChatRequest(BaseModel):
    role_id: str
    session_id: str
    message: str

import type {
  AvatarProfile,
  AvatarMemories,
  CreateAvatarRequest,
  CreateAvatarResponse,
  UpdateAvatarRequest,
  RegenerateAvatarRequest,
  RegenerateAvatarResponse,
  ChatHistoryItem,
  ChatSession,
} from '../types/avatar';

const AVATAR_API_BASE = import.meta.env.VITE_AVATAR_API_BASE || 'http://localhost:8485';

const TOKEN_KEY = 'airvana_token';

const getHeaders = (): HeadersInit => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

/**
 * 创建分身画像
 */
export const createAvatar = async (request: CreateAvatarRequest): Promise<CreateAvatarResponse> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/create`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '创建分身失败');
  }

  return response.json();
};

/**
 * 获取当前用户的所有角色列表
 */
export const listAvatars = async (): Promise<AvatarProfile[]> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/list`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取角色列表失败');
  }

  const data = await response.json();
  return data.avatars;
};

/**
 * 获取分身画像
 */
export const getAvatar = async (roleId: string): Promise<AvatarProfile> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取分身失败');
  }

  return response.json();
};

/**
 * 更新分身画像
 */
export const updateAvatar = async (roleId: string, updates: UpdateAvatarRequest): Promise<{ success: boolean; message: string }> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '更新分身失败');
  }

  return response.json();
};

/**
 * 删除分身（软删除）
 */
export const deleteAvatar = async (roleId: string): Promise<{ success: boolean; message: string }> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '删除分身失败');
  }

  return response.json();
};

/**
 * 重新生成画像
 */
export const regenerateAvatar = async (roleId: string, request: RegenerateAvatarRequest = {}): Promise<RegenerateAvatarResponse> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}/regenerate`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '重新生成失败');
  }

  return response.json();
};

/**
 * 上传分身头像
 */
export const uploadAvatarImage = async (roleId: string, file: File): Promise<{ success: boolean; avatar_url: string }> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}/upload-avatar`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '上传头像失败');
  }

  return response.json();
};

/**
 * 获取头像完整 URL
 */
export const getAvatarImageUrl = (avatarUrl: string | null): string | null => {
  if (!avatarUrl) return null;
  return `${AVATAR_API_BASE}${avatarUrl}`;
};

/**
 * 流式聊天（SSE）
 */
export const streamAvatarChat = async (
  roleId: string,
  sessionId: string,
  message: string,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (error: Error) => void
): Promise<void> => {
  try {
    const response = await fetch(`${AVATAR_API_BASE}/avatar/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        role_id: roleId,
        session_id: sessionId,
        message,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '聊天请求失败');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法读取响应流');
    }

    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value);
      const lines = text.split('\n\n');
      for (const line of lines) {
        if (line.startsWith('data:')) {
          const content = line.slice(5);
          if (content !== '[DONE]') {
            onChunk(content);
          }
        }
      }
    }

    onDone();
  } catch (error) {
    onError(error as Error);
  }
};

/**
 * 获取聊天会话列表
 */
export const getChatSessions = async (roleId: string): Promise<ChatSession[]> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/chat/sessions/${roleId}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取会话列表失败');
  }

  const data = await response.json();
  return data.sessions;
};

/**
 * 获取聊天历史
 */
export const getChatHistory = async (
  roleId: string,
  sessionId: string,
  limit: number = 50
): Promise<ChatHistoryItem[]> => {
  const response = await fetch(
    `${AVATAR_API_BASE}/avatar/chat/history/${roleId}/${sessionId}?limit=${limit}`,
    {
      method: 'GET',
      headers: getHeaders(),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取聊天历史失败');
  }

  const data = await response.json();
  return data.history;
};

/**
 * 手动触发反思
 */
export const triggerReflection = async (roleId: string): Promise<Record<string, unknown>> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/reflect`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ role_id: roleId }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '触发反思失败');
  }

  return response.json();
};

/**
 * 获取分身记忆（长期记忆 + 历史记忆）
 */
export const getAvatarMemories = async (roleId: string): Promise<AvatarMemories> => {
  const response = await fetch(`${AVATAR_API_BASE}/avatar/${roleId}/memories`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取记忆失败');
  }

  return response.json();
};

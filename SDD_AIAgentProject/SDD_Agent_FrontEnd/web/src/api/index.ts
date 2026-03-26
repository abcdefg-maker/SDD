import type { ChatRequest, GameConfig, GenerateTitleRequest } from '../types';

// API 基础地址
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8484';

// 获取 Token（统一使用登录系统的 airvana_token）
const getToken = (): string => {
  const token = localStorage.getItem('airvana_token');
  return token ? `Bearer ${token}` : '';
};

// 通用请求头
const getHeaders = (): HeadersInit => ({
  'Content-Type': 'application/json',
  'Authorization': getToken(),
});

/**
 * 流式聊天
 * @param request 聊天请求
 * @param onChunk 收到数据块时的回调
 * @param onDone 完成时的回调
 */
export const streamChat = async (
  request: ChatRequest,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (error: Error) => void
): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '请求失败');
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
      // 解析 SSE 格式: data:xxx\n\n
      const lines = text.split('\n\n');
      for (const line of lines) {
        if (line.startsWith('data:')) {
          const content = line.slice(5);
          onChunk(content);
        }
      }
    }

    onDone();
  } catch (error) {
    onError(error as Error);
  }
};

/**
 * 生成会话标题
 */
export const generateTitle = async (request: GenerateTitleRequest): Promise<string> => {
  const response = await fetch(`${API_BASE}/chat/title`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '生成标题失败');
  }

  const data = await response.json();
  return data.title;
};

/**
 * 获取游戏配置
 */
export const getGameConfig = async (): Promise<GameConfig> => {
  const response = await fetch(`${API_BASE}/aiad/config`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取配置失败');
  }

  return response.json();
};

/**
 * 获取系统提示词
 */
export const getSystemPrompt = async (): Promise<{ prompt_content: string }> => {
  const response = await fetch(`${API_BASE}/chat/system-prompt`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取系统提示词失败');
  }

  return response.json();
};

/**
 * 更新系统提示词
 */
export const updateSystemPrompt = async (promptContent: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/chat/system-prompt`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ prompt_content: promptContent }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '更新系统提示词失败');
  }
};
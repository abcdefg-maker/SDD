import type {
  TaskListResponse,
  TaskDetail,
  UpdateTaskRequest,
  MoveTaskRequest,
  TriggerRunRequest,
} from '../types/task';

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

/**
 * 获取任务列表
 */
export const listTasks = async (): Promise<TaskListResponse> => {
  const response = await fetch(`${AVATAR_API_BASE}/task/list`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取任务列表失败');
  }

  return response.json();
};

/**
 * 获取任务详情
 */
export const getTaskDetail = async (filename: string): Promise<TaskDetail> => {
  const response = await fetch(`${AVATAR_API_BASE}/task/${filename}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取任务详情失败');
  }

  return response.json();
};

/**
 * 更新任务内容
 */
export const updateTask = async (filename: string, request: UpdateTaskRequest): Promise<{ success: boolean; message: string }> => {
  const response = await fetch(`${AVATAR_API_BASE}/task/${filename}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '更新任务失败');
  }

  return response.json();
};

/**
 * 移动任务到目标状态
 */
export const moveTask = async (filename: string, request: MoveTaskRequest): Promise<{ success: boolean; status: string }> => {
  const response = await fetch(`${AVATAR_API_BASE}/task/${filename}/move`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '移动任务失败');
  }

  return response.json();
};

/**
 * 触发任务执行
 */
export const triggerTaskRun = async (request: TriggerRunRequest): Promise<{ success: boolean; status: string }> => {
  const response = await fetch(`${AVATAR_API_BASE}/task/trigger-run`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '触发执行失败');
  }

  return response.json();
};

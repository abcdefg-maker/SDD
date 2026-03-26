/**
 * 文件管理 API
 */

// API 基础地址
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8484';

// 通用请求头
const getHeaders = (): HeadersInit => ({
  'Content-Type': 'application/json',
});

/**
 * 获取文件树
 */
export const getFileTree = async (): Promise<{ tree: any[] }> => {
  const response = await fetch(`${API_BASE}/file/tree`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取文件树失败');
  }

  return response.json();
};

/**
 * 获取文件内容
 */
export const getFileContent = async (path: string): Promise<{ path: string; content: string }> => {
  const response = await fetch(`${API_BASE}/file/content?path=${encodeURIComponent(path)}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '获取文件内容失败');
  }

  return response.json();
};

/**
 * 保存文件
 */
export const saveFile = async (path: string, content: string): Promise<{ message: string }> => {
  const response = await fetch(`${API_BASE}/file/save`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, content }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '保存文件失败');
  }

  return response.json();
};

/**
 * 创建文件/文件夹
 */
export const createFile = async (
  parentPath: string,
  name: string,
  type: 'file' | 'folder'
): Promise<{ message: string; path: string }> => {
  const response = await fetch(`${API_BASE}/file/create`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ parent_path: parentPath, name, type }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '创建失败');
  }

  return response.json();
};

/**
 * 删除文件/文件夹
 */
export const deleteFile = async (path: string, type: 'file' | 'folder'): Promise<{ message: string }> => {
  const response = await fetch(`${API_BASE}/file/delete`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, type }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '删除失败');
  }

  return response.json();
};

/**
 * 重命名文件/文件夹
 */
export const renameFile = async (path: string, newName: string): Promise<{ message: string; new_path: string }> => {
  const response = await fetch(`${API_BASE}/file/rename`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path, new_name: newName }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '重命名失败');
  }

  return response.json();
};

/**
 * 生成图片
 */
export const generateImage = async (path: string): Promise<{ task_id: string; status: string; message: string }> => {
  const response = await fetch(`${API_BASE}/img/generate`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ path }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '生成图片失败');
  }

  return response.json();
};

/**
 * 查询图片生成状态
 */
export const getGenerateStatus = async (taskId: string): Promise<{
  task_id: string;
  status: 'processing' | 'completed' | 'failed';
  message: string;
  image_path?: string;
}> => {
  const response = await fetch(`${API_BASE}/img/status/${taskId}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '查询状态失败');
  }

  return response.json();
};

/**
 * 获取图片 URL
 */
export const getImageUrl = (path: string): string => {
  return `${API_BASE}/img/file?path=${encodeURIComponent(path)}`;
};

/**
 * 移动文件/文件夹
 */
export const moveFile = async (
  sourcePath: string,
  targetFolder: string
): Promise<{ message: string; old_path: string; new_path: string }> => {
  const response = await fetch(`${API_BASE}/file/move`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ source_path: sourcePath, target_folder: targetFolder }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '移动失败');
  }

  return response.json();
};

/**
 * Git 提交并推送
 */
export const gitCommit = async (message?: string): Promise<{
  success: boolean;
  message: string;
  has_changes: boolean;
  changed_files?: string[];
  commit_message?: string;
}> => {
  const response = await fetch(`${API_BASE}/file/commit`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ message: message || '' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Git 提交失败');
  }

  return response.json();
};

import type { LoginRequest, RegisterRequest, AuthResponse, UserInfo } from '../types/auth';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8484';

/**
 * 用户注册
 */
export const register = async (request: RegisterRequest): Promise<AuthResponse> => {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '注册失败');
  }

  return response.json();
};

/**
 * 用户登录
 */
export const login = async (request: LoginRequest): Promise<AuthResponse> => {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '登录失败');
  }

  return response.json();
};

/**
 * 上传用户头像
 */
export const uploadUserAvatar = async (token: string, file: File): Promise<{ success: boolean; avatar_url: string; user: UserInfo }> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/auth/upload-avatar`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '上传头像失败');
  }

  return response.json();
};

/**
 * 获取用户头像完整 URL
 */
export const getUserAvatarUrl = (avatarPath: string | null): string | null => {
  if (!avatarPath) return null;
  return `${API_BASE}${avatarPath}`;
};

/**
 * 获取当前用户信息
 */
export const getMe = async (token: string): Promise<UserInfo> => {
  const response = await fetch(`${API_BASE}/auth/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Token 无效');
  }

  const data = await response.json();
  return data.user;
};

/**
 * 更新用户资料（用户名/邮箱）
 */
export const updateProfile = async (
  token: string,
  data: { username?: string; email?: string },
): Promise<UserInfo> => {
  const response = await fetch(`${API_BASE}/auth/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '更新失败');
  }

  const result = await response.json();
  return result.user;
};

/**
 * 修改密码（需登录）
 */
export const changePassword = async (
  token: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> => {
  const response = await fetch(`${API_BASE}/auth/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '修改密码失败');
  }
};

/**
 * 通过邮箱重置密码（无需登录）
 */
export const resetPassword = async (email: string, newPassword: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, new_password: newPassword }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '重置密码失败');
  }
};

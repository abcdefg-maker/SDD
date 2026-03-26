// 登录请求
export interface LoginRequest {
  username: string;
  password: string;
}

// 注册请求
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

// 用户信息
export interface UserInfo {
  id: number;
  username: string;
  email: string;
  avatar: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

// 认证响应（登录/注册）
export interface AuthResponse {
  user: UserInfo;
  token: string;
}

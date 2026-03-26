import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { UserInfo } from '../types/auth';
import * as authApi from '../api/auth';

const TOKEN_KEY = 'airvana_token';

interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  uploadAvatar: (file: File) => Promise<void>;
  updateProfile: (data: { username?: string; email?: string }) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  // 启动时验证 token
  useEffect(() => {
    const verifyToken = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setLoading(false);
        return;
      }
      try {
        const userInfo = await authApi.getMe(savedToken);
        setUser(userInfo);
        setToken(savedToken);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    verifyToken();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await authApi.login({ username, password });
    localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const result = await authApi.register({ username, email, password });
    localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const uploadAvatar = useCallback(async (file: File) => {
    if (!token) throw new Error('未登录');
    const result = await authApi.uploadUserAvatar(token, file);
    // 头像文件名不变，加时间戳破浏览器缓存
    setUser({
      ...result.user,
      avatar: result.user.avatar ? `${result.user.avatar}?t=${Date.now()}` : result.user.avatar,
    });
  }, [token]);

  const updateProfile = useCallback(async (data: { username?: string; email?: string }) => {
    if (!token) throw new Error('未登录');
    const updatedUser = await authApi.updateProfile(token, data);
    setUser(updatedUser);
  }, [token]);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    if (!token) throw new Error('未登录');
    await authApi.changePassword(token, oldPassword, newPassword);
    logout();
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, uploadAvatar, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

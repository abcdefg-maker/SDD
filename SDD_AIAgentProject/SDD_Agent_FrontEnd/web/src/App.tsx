import React, { useState } from 'react';
import { Layout, Menu, ConfigProvider, Button, Spin, Avatar } from 'antd';
import { MessageOutlined, PictureOutlined, HomeOutlined, AppstoreOutlined, UserOutlined, LogoutOutlined, ProjectOutlined } from '@ant-design/icons';
import { Routes, Route, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import zhCN from 'antd/locale/zh_CN';
import type { MenuProps } from 'antd';
import { ChatPage, ImgAgentsPage, GamesPage, AvatarPage, LoginPage, ProfileSettingsModal, TaskPage, HomePage } from './components';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { getUserAvatarUrl } from './api/auth';
import { SurvivorGame } from './games/survivor/SurvivorGame';
import { MergeGame } from './games/merge/MergeGame';
import { HappyMatchGame } from './games/happyxiaoxiao6/HappyMatchGame';
import { LongmaochiyuGame } from './games/longmaochiyu/LongmaochiyuGame';
import './App.css';

const { Header, Content } = Layout;

// 游戏路由映射组件
const gameComponents: Record<string, React.FC> = {
  survivor: SurvivorGame,
  merge: MergeGame,
  happymatch: HappyMatchGame,
  longmaochiyu: LongmaochiyuGame,
};

const GameRouter: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const GameComponent = gameId ? gameComponents[gameId] : null;
  if (!GameComponent) return <Navigate to="/games" replace />;
  return <GameComponent />;
};

const AppContent: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // 菜单项
  const menuItems: MenuProps['items'] = [
    {
      key: '/',
      icon: <HomeOutlined className="menu-icon menu-icon-home" />,
      label: '首页',
    },
    {
      key: '/imgagents',
      icon: <PictureOutlined className="menu-icon menu-icon-img" />,
      label: 'AI 图片生成',
    },
    {
      key: '/avatar',
      icon: <UserOutlined className="menu-icon menu-icon-avatar" />,
      label: 'AI 分身',
    },
    {
      key: '/chat',
      icon: <MessageOutlined className="menu-icon menu-icon-chat" />,
      label: 'AI 对话',
    },
    {
      key: '/games',
      icon: <AppstoreOutlined className="menu-icon menu-icon-games" />,
      label: '小游戏',
    },
    {
      key: '/task',
      icon: <ProjectOutlined className="menu-icon menu-icon-task" />,
      label: '任务面板',
    },
  ];

  // 菜单点击 → navigate
  const handleMenuClick: MenuProps['onClick'] = (e) => {
    navigate(e.key);
  };

  // 从 pathname 派生当前选中菜单
  const getSelectedKey = () => {
    const path = location.pathname;
    if (path.startsWith('/avatar')) return '/avatar';
    if (path.startsWith('/games')) return '/games';
    if (path.startsWith('/chat')) return '/chat';
    if (path.startsWith('/imgagents')) return '/imgagents';
    if (path.startsWith('/task')) return '/task';
    return '/';
  };

  // 加载中
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  // 登录页独立渲染（不带顶部菜单栏）
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout className="app-container">
      {/* 统一的顶部菜单栏 */}
      <Header className="app-header">
        <div className="header-brand">Airvana</div>
        <Menu
          mode="horizontal"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          onClick={handleMenuClick}
          className="header-menu"
          theme="dark"
        />
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar
            size={36}
            src={getUserAvatarUrl(user.avatar)}
            icon={<UserOutlined />}
            style={{ backgroundColor: '#1890ff' }}
          />
          <span
            style={{ color: 'rgba(255,255,255,0.85)', cursor: 'pointer' }}
            onClick={() => setProfileModalVisible(true)}
            title="账户设置"
          >{user.username}</span>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={logout}
            style={{ color: 'rgba(255,255,255,0.65)' }}
          >
            退出
          </Button>
        </div>
      </Header>

      {/* 页面内容区 — 路由 */}
      <Content className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/avatar" element={<AvatarPage />} />
          <Route path="/avatar/:roleId" element={<AvatarPage />} />
          <Route path="/avatar/:roleId/chat" element={<AvatarPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/games/:gameId" element={<GameRouter />} />
          <Route path="/imgagents" element={<ImgAgentsPage />} />
          <Route path="/task" element={<TaskPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Content>

      <ProfileSettingsModal open={profileModalVisible} onClose={() => setProfileModalVisible(false)} />
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ConfigProvider>
  );
};

export default App;

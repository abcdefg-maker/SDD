import React, { useState, useCallback } from 'react';
import { Layout } from 'antd';
import { v4 as uuidv4 } from 'uuid';
import ChatPanel from './ChatPanel';
import SessionList from './SessionList';
import GameConfigPanel from './GameConfigPanel';
import type { Session, Message, UserSelection } from '../types';

const { Sider, Content } = Layout;

const ChatPage: React.FC = () => {
  // 会话列表
  const [sessions, setSessions] = useState<Session[]>([]);
  // 当前会话
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  // 消息（按会话存储）
  const [messagesMap, setMessagesMap] = useState<Record<string, Message[]>>({});
  // 游戏配置选择
  const [userSelection, setUserSelection] = useState<UserSelection>({});

  // 当前会话的消息
  const currentMessages = currentSession
    ? messagesMap[currentSession.id] || []
    : [];

  // 设置当前会话的消息
  const setCurrentMessages = useCallback((updater: React.SetStateAction<Message[]>) => {
    if (!currentSession) return;

    setMessagesMap(prev => {
      const currentMsgs = prev[currentSession.id] || [];
      const newMsgs = typeof updater === 'function' ? updater(currentMsgs) : updater;
      return {
        ...prev,
        [currentSession.id]: newMsgs
      };
    });
  }, [currentSession]);

  // 创建新会话
  const handleCreateSession = useCallback(() => {
    const newSession: Session = {
      id: uuidv4(),
      title: '新对话',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSession(newSession);
    setMessagesMap(prev => ({
      ...prev,
      [newSession.id]: []
    }));
  }, []);

  // 选择会话
  const handleSelectSession = useCallback((session: Session) => {
    setCurrentSession(session);
  }, []);

  // 删除会话
  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    setMessagesMap(prev => {
      const newMap = { ...prev };
      delete newMap[sessionId];
      return newMap;
    });
    if (currentSession?.id === sessionId) {
      setCurrentSession(null);
    }
  }, [currentSession]);

  // 更新会话（如更新标题）
  const handleSessionUpdate = useCallback((updatedSession: Session) => {
    setSessions(prev =>
      prev.map(s => s.id === updatedSession.id ? updatedSession : s)
    );
    if (currentSession?.id === updatedSession.id) {
      setCurrentSession(updatedSession);
    }
  }, [currentSession]);

  return (
    <Layout style={{ height: '100%', background: 'transparent' }}>
      <Sider width={280} className="app-sider left-sider">
        <SessionList
          sessions={sessions}
          currentSession={currentSession}
          onSelect={handleSelectSession}
          onCreate={handleCreateSession}
          onDelete={handleDeleteSession}
        />
      </Sider>
      <Content className="app-content">
        <ChatPanel
          session={currentSession}
          messages={currentMessages}
          setMessages={setCurrentMessages}
          userSelection={userSelection}
          onSessionUpdate={handleSessionUpdate}
        />
      </Content>
      <Sider width={300} className="app-sider right-sider">
        <GameConfigPanel
          selection={userSelection}
          onSelectionChange={setUserSelection}
        />
      </Sider>
    </Layout>
  );
};

export default ChatPage;

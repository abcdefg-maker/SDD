import React from 'react';
import { List, Button, Typography, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, MessageOutlined } from '@ant-design/icons';
import type { Session } from '../types';
import './SessionList.css';

const { Text } = Typography;

interface SessionListProps {
  sessions: Session[];
  currentSession: Session | null;
  onSelect: (session: Session) => void;
  onCreate: () => void;
  onDelete: (sessionId: string) => void;
}

const SessionList: React.FC<SessionListProps> = ({
  sessions,
  currentSession,
  onSelect,
  onCreate,
  onDelete
}) => {
  // 格式化时间
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="session-list">
      <div className="session-list-header">
        <Text strong>会话列表</Text>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="small"
          onClick={onCreate}
        >
          新建
        </Button>
      </div>

      <List
        className="session-list-content"
        dataSource={sessions}
        renderItem={(session) => (
          <List.Item
            className={`session-item ${currentSession?.id === session.id ? 'active' : ''}`}
            onClick={() => onSelect(session)}
            actions={[
              <Popconfirm
                key="delete"
                title="确定删除此会话？"
                onConfirm={(e) => {
                  e?.stopPropagation();
                  onDelete(session.id);
                }}
                onCancel={(e) => e?.stopPropagation()}
                okText="删除"
                cancelText="取消"
              >
                <Button
                  type="text"
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={(e) => e.stopPropagation()}
                  danger
                />
              </Popconfirm>
            ]}
          >
            <List.Item.Meta
              avatar={<MessageOutlined className="session-icon" />}
              title={session.title || '新对话'}
              description={formatTime(session.updatedAt)}
            />
          </List.Item>
        )}
        locale={{ emptyText: '暂无会话' }}
      />
    </div>
  );
};

export default SessionList;
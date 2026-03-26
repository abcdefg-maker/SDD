import React, { useEffect, useRef } from 'react';
import { Avatar, Spin } from 'antd';
import { UserOutlined, RobotOutlined } from '@ant-design/icons';
import Markdown from 'react-markdown';
import type { Message } from '../types';
import './MessageList.css';

interface MessageListProps {
  messages: Message[];
  loading?: boolean;
  streamingContent?: string;
}

const MessageList: React.FC<MessageListProps> = ({
  messages,
  loading = false,
  streamingContent = ''
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  return (
    <div className="message-list">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`message-item ${message.role}`}
        >
          <Avatar
            className="message-avatar"
            icon={message.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
            style={{
              backgroundColor: message.role === 'user' ? '#1890ff' : '#52c41a'
            }}
          />
          <div className="message-content">
            <div className="message-bubble">
              {message.role === 'assistant' ? (
                <Markdown>{message.content}</Markdown>
              ) : (
                message.content
              )}
            </div>
          </div>
        </div>
      ))}

      {/* 流式输出中的消息 */}
      {(loading || streamingContent) && (
        <div className="message-item assistant">
          <Avatar
            className="message-avatar"
            icon={<RobotOutlined />}
            style={{ backgroundColor: '#52c41a' }}
          />
          <div className="message-content">
            <div className="message-bubble">
              {streamingContent ? <Markdown>{streamingContent}</Markdown> : <Spin size="small" />}
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;
import React, { useState, useCallback } from 'react';
import { message } from 'antd';
import { v4 as uuidv4 } from 'uuid';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { streamChat, generateTitle } from '../api';
import type { Message, Session, UserSelection } from '../types';
import './ChatPanel.css';

interface ChatPanelProps {
  session: Session | null;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  userSelection?: UserSelection;
  onSessionUpdate?: (session: Session) => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({
  session,
  messages,
  setMessages,
  userSelection,
  onSessionUpdate
}) => {
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');

  // 构建用户上下文
  const buildUserContext = useCallback((): string => {
    if (!userSelection) return '';

    const parts: string[] = [];
    if (userSelection.categorize) {
      parts.push(`游戏分类: ${userSelection.categorize.categorize_name}(${userSelection.categorize.categorize_code})`);
    }
    if (userSelection.template) {
      parts.push(`游戏模版: ${userSelection.template.template_name}(${userSelection.template.template_code})`);
    }
    if (userSelection.adGame) {
      parts.push(`广告游戏: ${userSelection.adGame.game_name}(${userSelection.adGame.game_code})`);
    }

    return parts.length > 0 ? `用户的游戏配置选择：${parts.join('，')}` : '';
  }, [userSelection]);

  // 发送消息
  const handleSend = useCallback(async (content: string) => {
    if (!session) {
      message.warning('请先创建或选择一个会话');
      return;
    }

    // 添加用户消息
    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMessage]);

    // 开始流式请求
    setLoading(true);
    setStreamingContent('');

    let fullResponse = '';

    await streamChat(
      {
        session_id: session.id,
        message: content,
        user_context: buildUserContext()
      },
      // onChunk
      (chunk) => {
        fullResponse += chunk;
        setStreamingContent(fullResponse);
      },
      // onDone
      () => {
        // 添加助手消息
        const assistantMessage: Message = {
          id: uuidv4(),
          role: 'assistant',
          content: fullResponse,
          timestamp: Date.now()
        };
        setMessages(prev => [...prev, assistantMessage]);
        setStreamingContent('');
        setLoading(false);

        // 如果是第一条消息，生成标题
        if (messages.length === 0 && onSessionUpdate) {
          generateTitle({ message: content })
            .then(title => {
              onSessionUpdate({
                ...session,
                title,
                updatedAt: Date.now()
              });
            })
            .catch(console.error);
        }
      },
      // onError
      (error) => {
        message.error(error.message || '请求失败');
        setStreamingContent('');
        setLoading(false);
      }
    );
  }, [session, messages.length, buildUserContext, setMessages, onSessionUpdate]);

  return (
    <div className="chat-panel">
      {session ? (
        <>
          <div className="chat-header">
            <h3>{session.title || '新对话'}</h3>
          </div>
          <MessageList
            messages={messages}
            loading={loading && !streamingContent}
            streamingContent={streamingContent}
          />
          <ChatInput
            onSend={handleSend}
            disabled={loading}
            placeholder="输入消息，Ctrl+Enter 发送"
          />
        </>
      ) : (
        <div className="chat-empty">
          <p>请创建或选择一个会话开始聊天</p>
        </div>
      )}
    </div>
  );
};

export default ChatPanel;
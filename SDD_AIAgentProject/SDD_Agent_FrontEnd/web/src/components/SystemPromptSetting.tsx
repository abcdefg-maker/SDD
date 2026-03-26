import React, { useState } from 'react';
import { Button, Modal, Input, message, Spin } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { getSystemPrompt, updateSystemPrompt } from '../api';
import './SystemPromptSetting.css';

const { TextArea } = Input;

const SystemPromptSetting: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [promptContent, setPromptContent] = useState('');

  const handleOpen = async () => {
    setVisible(true);
    setLoading(true);
    try {
      const data = await getSystemPrompt();
      setPromptContent(data.prompt_content);
    } catch (error) {
      const err = error as Error;
      message.error(err.message || '获取系统提示词失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!promptContent.trim()) {
      message.warning('系统提示词不能为空');
      return;
    }

    setSaving(true);
    try {
      await updateSystemPrompt(promptContent);
      message.success('系统提示词已更新，新对话将使用新的提示词');
      setVisible(false);
    } catch (error) {
      const err = error as Error;
      message.error(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setVisible(false);
  };

  return (
    <>
      <Button
        icon={<SettingOutlined />}
        onClick={handleOpen}
        type="text"
        className="system-prompt-btn"
      >
        系统提示词设置
      </Button>

      <Modal
        title="系统提示词设置"
        open={visible}
        onOk={handleSave}
        onCancel={handleCancel}
        width={800}
        confirmLoading={saving}
        okText="保存并生效"
        cancelText="取消"
        className="system-prompt-modal"
        styles={{
          wrapper: { },
          header: { background: '#1e1e1e', borderBottom: '1px solid #333', padding: '16px 24px', marginBottom: 0 },
          body: { background: '#1e1e1e', padding: '24px' },
          footer: { background: '#1e1e1e', borderTop: '1px solid #333', padding: '16px 24px', marginTop: 0 },
          mask: { background: 'rgba(0, 0, 0, 0.6)' },
        }}
      >
        {loading ? (
          <div className="loading-container">
            <Spin />
          </div>
        ) : (
          <>
            <div className="prompt-tips">
              <p>修改后点击保存，新的对话将使用更新后的系统提示词。</p>
              <p>
                可用占位符: <code>{'{game_config}'}</code> - 游戏配置,{' '}
                <code>{'{user_context}'}</code> - 用户上下文
              </p>
            </div>
            <TextArea
              value={promptContent}
              onChange={(e) => setPromptContent(e.target.value)}
              rows={20}
              className="prompt-textarea"
              placeholder="请输入系统提示词..."
            />
          </>
        )}
      </Modal>
    </>
  );
};

export default SystemPromptSetting;
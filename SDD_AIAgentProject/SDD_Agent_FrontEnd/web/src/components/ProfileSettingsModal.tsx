import React, { useRef, useState } from 'react';
import { Modal, Tabs, Form, Input, Button, Avatar, message } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined, CameraOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { getUserAvatarUrl } from '../api/auth';

interface ProfileSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({ open, onClose }) => {
  const { user, updateProfile, changePassword, uploadAvatar } = useAuth();
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      message.error('文件大小不能超过 5MB');
      return;
    }
    try {
      await uploadAvatar(file);
      message.success('头像更新成功');
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '上传失败');
    }
    e.target.value = '';
  };

  const handleUpdateProfile = async (values: { username?: string; email?: string }) => {
    setProfileLoading(true);
    try {
      const data: { username?: string; email?: string } = {};
      if (values.username && values.username !== user?.username) data.username = values.username;
      if (values.email && values.email !== user?.email) data.email = values.email;
      if (!data.username && !data.email) {
        message.info('没有需要更新的内容');
        return;
      }
      await updateProfile(data);
      message.success('资料更新成功');
      onClose();
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (values: { old_password: string; new_password: string }) => {
    setPasswordLoading(true);
    try {
      await changePassword(values.old_password, values.new_password);
      message.success('密码修改成功，请重新登录');
      onClose();
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <Modal
      title="账户设置"
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <Tabs
        items={[
          {
            key: 'profile',
            label: '基本资料',
            children: (
              <Form
                form={profileForm}
                onFinish={handleUpdateProfile}
                layout="vertical"
                initialValues={{ username: user?.username, email: user?.email }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
                  <div
                    style={{ position: 'relative', cursor: 'pointer' }}
                    onClick={() => fileInputRef.current?.click()}
                    title="点击更换头像"
                  >
                    <Avatar
                      size={80}
                      src={getUserAvatarUrl(user?.avatar ?? null)}
                      icon={<UserOutlined />}
                      style={{ backgroundColor: '#1890ff' }}
                    />
                    <div style={{
                      position: 'absolute', bottom: 0, right: 0,
                      width: 24, height: 24, borderRadius: '50%',
                      backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <CameraOutlined style={{ color: '#fff', fontSize: 13 }} />
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={handleAvatarChange}
                    />
                  </div>
                </div>
                <Form.Item
                  name="username"
                  label="用户名"
                  rules={[{ required: true, message: '请输入用户名' }]}
                >
                  <Input prefix={<UserOutlined />} />
                </Form.Item>
                <Form.Item
                  name="email"
                  label="邮箱"
                  rules={[
                    { required: true, message: '请输入邮箱' },
                    { type: 'email', message: '请输入有效的邮箱地址' },
                  ]}
                >
                  <Input prefix={<MailOutlined />} />
                </Form.Item>
                <Form.Item>
                  <Button type="primary" htmlType="submit" block loading={profileLoading}>
                    保存
                  </Button>
                </Form.Item>
              </Form>
            ),
          },
          {
            key: 'password',
            label: '修改密码',
            children: (
              <Form
                form={passwordForm}
                onFinish={handleChangePassword}
                layout="vertical"
              >
                <Form.Item
                  name="old_password"
                  label="当前密码"
                  rules={[{ required: true, message: '请输入当前密码' }]}
                >
                  <Input.Password prefix={<LockOutlined />} />
                </Form.Item>
                <Form.Item
                  name="new_password"
                  label="新密码"
                  rules={[
                    { required: true, message: '请输入新密码' },
                    { min: 6, message: '密码至少 6 位' },
                  ]}
                >
                  <Input.Password prefix={<LockOutlined />} />
                </Form.Item>
                <Form.Item>
                  <Button type="primary" htmlType="submit" block loading={passwordLoading}>
                    修改密码
                  </Button>
                </Form.Item>
              </Form>
            ),
          },
        ]}
      />
    </Modal>
  );
};

export default ProfileSettingsModal;

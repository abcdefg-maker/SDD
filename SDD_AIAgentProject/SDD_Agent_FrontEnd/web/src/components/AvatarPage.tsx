import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Avatar as AntAvatar, Button, Input, Card, List, Tag, Spin, Empty, message, Select, Typography, Modal, Form, DatePicker, Slider, Divider, Upload } from 'antd';
import { PlusOutlined, ArrowLeftOutlined, MessageOutlined, ReloadOutlined, SyncOutlined, UserOutlined, RobotOutlined, EditOutlined, DeleteOutlined, MinusCircleOutlined, CameraOutlined } from '@ant-design/icons';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import { createAvatar, getAvatar, listAvatars, updateAvatar, deleteAvatar, regenerateAvatar, uploadAvatarImage, getAvatarImageUrl, streamAvatarChat, getChatHistory, getChatSessions, triggerReflection, getAvatarMemories } from '../api/avatar';
import { getUserAvatarUrl } from '../api/auth';
import { useAuth } from '../contexts/AuthContext';
import AvatarProfileCard from './AvatarProfileCard';
import AvatarMemoryPanel from './AvatarMemoryPanel';
import type { AvatarProfile, AvatarMemories, ChatHistoryItem, ChatSession, UpdateAvatarRequest, BigFive, SchwartzValues, ExampleDialogue } from '../types/avatar';
import './AvatarPage.css';

const { TextArea } = Input;
const { Text } = Typography;

// 本地分身记录
interface LocalAvatar {
  role_id: string;
  description: string;
  status: string;
  name?: string;
  created_at: string;
  avatar_url?: string | null;
}

// 聊天消息
interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const BIG_FIVE_FIELDS = [
  { key: 'O', label: '开放性', color: '#1677ff' },
  { key: 'C', label: '尽责性', color: '#52c41a' },
  { key: 'E', label: '外向性', color: '#fa8c16' },
  { key: 'A', label: '宜人性', color: '#eb2f96' },
  { key: 'N', label: '神经质', color: '#722ed1' },
] as const;

const SCHWARTZ_FIELDS = [
  { key: 'self_direction', label: '自主' },
  { key: 'stimulation', label: '刺激' },
  { key: 'hedonism', label: '享乐' },
  { key: 'achievement', label: '成就' },
  { key: 'power', label: '权力' },
  { key: 'security', label: '安全' },
  { key: 'conformity', label: '遵从' },
  { key: 'tradition', label: '传统' },
  { key: 'benevolence', label: '仁慈' },
  { key: 'universalism', label: '普世' },
] as const;

const AvatarPage: React.FC = () => {
  const { user } = useAuth();
  const { roleId } = useParams<{ roleId?: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // 从 URL 派生视图模式（同一组件实例，不重新挂载）
  const view = useMemo(() => {
    if (!roleId) return 'list' as const;
    if (location.pathname.endsWith('/chat')) return 'chat' as const;
    return 'detail' as const;
  }, [roleId, location.pathname]);

  // 分身列表
  const [avatars, setAvatars] = useState<LocalAvatar[]>([]);
  const [listLoading, setListLoading] = useState(false);
  // 选中的分身详情
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarProfile | null>(null);
  // 创建输入
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  // 加载中
  const [loading, setLoading] = useState(false);
  // 记忆数据
  const [memories, setMemories] = useState<AvatarMemories | null>(null);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
  // 聊天相关
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatSessionId, setChatSessionId] = useState(() => uuidv4());
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  // 反思
  const [reflecting, setReflecting] = useState(false);
  // 重新生成
  const [regenerating, setRegenerating] = useState(false);
  // 编辑弹窗
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm] = Form.useForm();
  // 轮询定时器
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 清理轮询
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // 从 API 加载角色列表
  useEffect(() => {
    const fetchAvatars = async () => {
      setListLoading(true);
      try {
        const list = await listAvatars();
        setAvatars(list.map(a => ({
          role_id: a.role_id,
          description: a.description || '',
          status: a.status,
          name: a.name || undefined,
          created_at: a.created_at || new Date().toISOString(),
          avatar_url: a.avatar_url,
        })));
      } catch {
        // 加载失败静默处理
      } finally {
        setListLoading(false);
      }
    };
    fetchAvatars();
  }, []);

  // URL 直接访问时（刷新/直接链接），自动加载分身详情
  useEffect(() => {
    if (roleId && !selectedAvatar) {
      setLoading(true);
      setMemoriesLoading(true);
      Promise.all([
        getAvatar(roleId),
        getAvatarMemories(roleId).catch(() => null),
      ]).then(([profile, memoriesData]) => {
        setSelectedAvatar(profile);
        setMemories(memoriesData);
        // 如果是聊天视图，自动进入聊天
        if (view === 'chat') {
          setChatMessages([]);
          setChatInput('');
          setSessionsLoading(true);
          getChatSessions(profile.role_id).then(sessions => {
            if (sessions.length > 0) {
              setChatSessions(sessions);
              const latest = sessions[0];
              setChatSessionId(latest.session_id);
              getChatHistory(profile.role_id, latest.session_id, 100).then(history => {
                setChatMessages(
                  history
                    .filter((h: ChatHistoryItem) => h.role !== 'system')
                    .map((h: ChatHistoryItem) => ({
                      id: String(h.id),
                      role: h.role as 'user' | 'assistant',
                      content: h.content,
                    }))
                );
              });
            } else {
              const newId = uuidv4();
              setChatSessionId(newId);
              setChatSessions([{ session_id: newId, last_time: null, message_count: 0, preview: '' }]);
            }
          }).catch(() => {
            const newId = uuidv4();
            setChatSessionId(newId);
            setChatSessions([{ session_id: newId, last_time: null, message_count: 0, preview: '' }]);
          }).finally(() => {
            setSessionsLoading(false);
          });
        }
      }).catch(() => {
        navigate('/avatar');
      }).finally(() => {
        setLoading(false);
        setMemoriesLoading(false);
      });
    }
  }, [roleId]); // eslint-disable-line react-hooks/exhaustive-deps

  // 聊天自动滚动
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // 轮询 generating 状态
  const startPolling = useCallback((roleId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const profile = await getAvatar(roleId);
        if (profile.status !== 'generating') {
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
          setAvatars(prev =>
            prev.map(a =>
              a.role_id === roleId
                ? { ...a, status: profile.status, name: profile.name || a.description, avatar_url: profile.avatar_url }
                : a
            )
          );
          // 如果正在查看该角色的详情，也刷新详情数据
          setSelectedAvatar(prev =>
            prev?.role_id === roleId ? profile : prev
          );
        }
      } catch {
        // 忽略轮询错误
      }
    }, 3000);
  }, []);

  // 创建分身
  const handleCreate = async () => {
    if (!description.trim()) {
      message.warning('请输入描述');
      return;
    }
    setCreating(true);
    try {
      const result = await createAvatar({ description: description.trim() });
      const newAvatar: LocalAvatar = {
        role_id: result.role_id,
        description: description.trim(),
        status: result.status,
        created_at: new Date().toISOString(),
      };
      setAvatars(prev => [newAvatar, ...prev]);
      setDescription('');
      message.success(result.message);

      if (result.status === 'generating') {
        startPolling(result.role_id);
      }
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  // 查看详情
  const handleViewDetail = async (avatar: LocalAvatar) => {
    setLoading(true);
    setMemoriesLoading(true);
    try {
      const [profile, memoriesData] = await Promise.all([
        getAvatar(avatar.role_id),
        getAvatarMemories(avatar.role_id).catch(() => null),
      ]);
      setSelectedAvatar(profile);
      setMemories(memoriesData);
      // 同步状态
      setAvatars(prev =>
        prev.map(a =>
          a.role_id === avatar.role_id
            ? { ...a, status: profile.status, name: profile.name || a.description, avatar_url: profile.avatar_url }
            : a
        )
      );
      navigate(`/avatar/${avatar.role_id}`);
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
      setMemoriesLoading(false);
    }
  };

  // 进入聊天
  const handleEnterChat = async () => {
    if (!selectedAvatar) return;
    setChatMessages([]);
    setChatInput('');
    navigate(`/avatar/${selectedAvatar.role_id}/chat`);
    setSessionsLoading(true);
    try {
      const sessions = await getChatSessions(selectedAvatar.role_id);
      if (sessions.length > 0) {
        setChatSessions(sessions);
        const latest = sessions[0];
        setChatSessionId(latest.session_id);
        // 加载最近一个会话的消息
        const history = await getChatHistory(selectedAvatar.role_id, latest.session_id, 100);
        setChatMessages(
          history
            .filter((h: ChatHistoryItem) => h.role !== 'system')
            .map((h: ChatHistoryItem) => ({
              id: String(h.id),
              role: h.role as 'user' | 'assistant',
              content: h.content,
            }))
        );
      } else {
        // 无历史会话，新建一个
        const newId = uuidv4();
        setChatSessionId(newId);
        setChatSessions([{ session_id: newId, last_time: null, message_count: 0, preview: '' }]);
      }
    } catch (e: unknown) {
      message.error((e as Error).message);
      // fallback: 新建会话
      const newId = uuidv4();
      setChatSessionId(newId);
      setChatSessions([{ session_id: newId, last_time: null, message_count: 0, preview: '' }]);
    } finally {
      setSessionsLoading(false);
    }
  };

  // 加载聊天历史
  const handleLoadHistory = async (sessionId: string) => {
    if (!selectedAvatar) return;
    setChatSessionId(sessionId);
    setLoading(true);
    try {
      const history = await getChatHistory(selectedAvatar.role_id, sessionId, 100);
      setChatMessages(
        history
          .filter((h: ChatHistoryItem) => h.role !== 'system')
          .map((h: ChatHistoryItem) => ({
            id: String(h.id),
            role: h.role as 'user' | 'assistant',
            content: h.content,
          }))
      );
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // 发送消息
  const handleSend = async () => {
    if (!chatInput.trim() || !selectedAvatar || chatSending) return;
    const userMsg: ChatMsg = { id: uuidv4(), role: 'user', content: chatInput.trim() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setChatSending(true);

    const assistantId = uuidv4();
    setChatMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

    await streamAvatarChat(
      selectedAvatar.role_id,
      chatSessionId,
      userMsg.content,
      (chunk) => {
        setChatMessages(prev =>
          prev.map(m =>
            m.id === assistantId ? { ...m, content: m.content + chunk } : m
          )
        );
      },
      () => {
        setChatSending(false);
        // 乐观更新当前会话的 preview 和 count
        setChatSessions(prev =>
          prev.map(s =>
            s.session_id === chatSessionId
              ? { ...s, preview: userMsg.content.slice(0, 50), message_count: s.message_count + 2, last_time: new Date().toISOString() }
              : s
          )
        );
      },
      (error) => {
        message.error(error.message);
        setChatSending(false);
      }
    );
  };

  // 新建会话
  const handleNewSession = () => {
    const sessionId = uuidv4();
    setChatSessionId(sessionId);
    setChatSessions(prev => [
      { session_id: sessionId, last_time: null, message_count: 0, preview: '' },
      ...prev,
    ]);
    setChatMessages([]);
  };

  // 手动反思
  const handleReflect = async () => {
    if (!selectedAvatar) return;
    setReflecting(true);
    try {
      const result = await triggerReflection(selectedAvatar.role_id);
      if ((result as { status?: string }).status === 'ok') {
        message.success('反思完成');
        // 刷新画像和记忆
        const [profile, memoriesData] = await Promise.all([
          getAvatar(selectedAvatar.role_id),
          getAvatarMemories(selectedAvatar.role_id).catch(() => null),
        ]);
        setSelectedAvatar(profile);
        setMemories(memoriesData);
      } else {
        message.warning((result as { message?: string }).message || '反思未产生更新');
      }
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setReflecting(false);
    }
  };

  // 重新生成画像
  const handleRegenerate = async (description?: string) => {
    if (!selectedAvatar) return;
    setRegenerating(true);
    try {
      const result = await regenerateAvatar(
        selectedAvatar.role_id,
        description ? { description } : {}
      );
      message.success(result.message);
      // 更新本地状态为 generating
      setSelectedAvatar(prev => prev ? { ...prev, status: 'generating' } : null);
      setAvatars(prev =>
        prev.map(a =>
          a.role_id === selectedAvatar.role_id
            ? { ...a, status: 'generating' }
            : a
        )
      );
      // 启动轮询等待生成完成
      startPolling(selectedAvatar.role_id);
    } catch (e: unknown) {
      message.error((e as Error).message);
    } finally {
      setRegenerating(false);
    }
  };

  // 删除分身
  const handleDelete = () => {
    if (!selectedAvatar) return;
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除分身「${selectedAvatar.name || '未命名'}」吗？`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await deleteAvatar(selectedAvatar.role_id);
          message.success('删除成功');
          setAvatars(prev => prev.filter(a => a.role_id !== selectedAvatar.role_id));
          setSelectedAvatar(null);
          navigate('/avatar');
        } catch (e: unknown) {
          message.error((e as Error).message);
        }
      },
    });
  };

  // 上传头像
  const handleUploadAvatar = async (file: File) => {
    if (!selectedAvatar) return;
    try {
      await uploadAvatarImage(selectedAvatar.role_id, file);
      message.success('头像上传成功');
      // 刷新画像
      const profile = await getAvatar(selectedAvatar.role_id);
      setSelectedAvatar(profile);
    } catch (e: unknown) {
      message.error((e as Error).message);
    }
  };

  // 打开编辑弹窗
  const handleOpenEdit = () => {
    if (!selectedAvatar) return;
    editForm.setFieldsValue({
      name: selectedAvatar.name,
      gender: selectedAvatar.gender,
      birthdate: selectedAvatar.birthdate ? dayjs(selectedAvatar.birthdate) : null,
      country: selectedAvatar.country,
      address: selectedAvatar.address,
      language: selectedAvatar.language,
      education: selectedAvatar.education,
      occupation: selectedAvatar.occupation,
      core_values: selectedAvatar.core_values,
      interests: selectedAvatar.interests,
      description: selectedAvatar.description,
      big_five: selectedAvatar.big_five,
      schwartz_values: selectedAvatar.schwartz_values,
      speaking_style: selectedAvatar.speaking_style,
      catchphrases: selectedAvatar.catchphrases,
      example_dialogues: selectedAvatar.example_dialogues || [],
    });
    setEditModalOpen(true);
  };

  // 保存编辑
  const handleEditSave = async () => {
    if (!selectedAvatar) return;
    setEditSaving(true);
    try {
      const values = await editForm.validateFields();
      const updates: UpdateAvatarRequest = {};
      // 只提交有变更的字段
      const fields = ['name', 'gender', 'country', 'address', 'language', 'education', 'occupation', 'core_values', 'interests', 'description', 'speaking_style', 'catchphrases'] as const;
      for (const key of fields) {
        const newVal = values[key]?.trim() || null;
        const oldVal = selectedAvatar[key] || null;
        if (newVal !== oldVal) {
          (updates as Record<string, string>)[key] = newVal ?? '';
        }
      }
      // birthdate 特殊处理
      const newBirthdate = values.birthdate ? (values.birthdate as dayjs.Dayjs).format('YYYY-MM-DD') : null;
      const oldBirthdate = selectedAvatar.birthdate || null;
      if (newBirthdate !== oldBirthdate) {
        if (newBirthdate) updates.birthdate = newBirthdate;
      }
      // big_five 变更检测
      if (values.big_five && JSON.stringify(values.big_five) !== JSON.stringify(selectedAvatar.big_five)) {
        updates.big_five = values.big_five as BigFive;
      }
      // schwartz_values 变更检测
      if (values.schwartz_values && JSON.stringify(values.schwartz_values) !== JSON.stringify(selectedAvatar.schwartz_values)) {
        updates.schwartz_values = values.schwartz_values as SchwartzValues;
      }
      // example_dialogues 变更检测
      const newDialogues = (values.example_dialogues as ExampleDialogue[] || []).filter(
        (d: ExampleDialogue) => d && d.user?.trim() && d.assistant?.trim()
      );
      if (JSON.stringify(newDialogues) !== JSON.stringify(selectedAvatar.example_dialogues || [])) {
        updates.example_dialogues = newDialogues;
      }

      if (Object.keys(updates).length === 0) {
        message.info('没有修改');
        setEditModalOpen(false);
        setEditSaving(false);
        return;
      }

      await updateAvatar(selectedAvatar.role_id, updates);
      message.success('保存成功');
      setEditModalOpen(false);
      // 刷新画像
      const profile = await getAvatar(selectedAvatar.role_id);
      setSelectedAvatar(profile);
      // 同步列表中的名称
      setAvatars(prev =>
        prev.map(a =>
          a.role_id === selectedAvatar.role_id
            ? { ...a, name: profile.name || a.description }
            : a
        )
      );
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'errorFields' in e) return; // 表单验证失败
      message.error((e as Error).message);
    } finally {
      setEditSaving(false);
    }
  };

  // 键盘快捷键
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  // 返回列表
  const handleBack = () => {
    setSelectedAvatar(null);
    setMemories(null);
    navigate('/avatar');
  };

  // 返回详情
  const handleBackToDetail = () => {
    if (selectedAvatar) {
      navigate(`/avatar/${selectedAvatar.role_id}`);
    } else {
      navigate('/avatar');
    }
  };

  const statusTag = (status: string) => {
    const map: Record<string, { color: string; text: string }> = {
      pending: { color: 'default', text: '待处理' },
      generating: { color: 'processing', text: '生成中' },
      completed: { color: 'success', text: '已完成' },
      failed: { color: 'error', text: '失败' },
    };
    const s = map[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  // 列表视图
  if (view === 'list') {
    return (
      <div className="avatar-page">
        {/* 创建区域 */}
        <div className="avatar-create-section">
          <Card title="创建 AI 分身" size="small">
            <TextArea
              placeholder="描述你的分身，例如：一个热爱科技的 30 岁男性软件工程师，喜欢读书和户外运动"
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              style={{ marginBottom: 8 }}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              loading={creating}
              onClick={handleCreate}
              block
            >
              创建分身
            </Button>
          </Card>
        </div>

        {/* 分身列表 */}
        <div className="avatar-list">
          <Spin spinning={listLoading}>
          {avatars.length > 0 ? (
            <List
              grid={{ gutter: 16, column: 2, xs: 1, sm: 1, md: 2 }}
              dataSource={avatars}
              renderItem={(item) => (
                <List.Item>
                  <Card
                    className="avatar-card"
                    size="small"
                    onClick={() => handleViewDetail(item)}
                    title={
                      <span style={{ display: 'flex', alignItems: 'center' }}>
                        <AntAvatar
                          size={32}
                          src={getAvatarImageUrl(item.avatar_url ?? null)}
                          icon={<UserOutlined />}
                          style={{ marginRight: 8, flexShrink: 0 }}
                        />
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.name || item.description.slice(0, 20)}
                        </span>
                        <span className="avatar-card-status">{statusTag(item.status)}</span>
                      </span>
                    }
                  >
                    <Text type="secondary" ellipsis>{item.description}</Text>
                    <div style={{ marginTop: 4 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {new Date(item.created_at).toLocaleDateString()}
                      </Text>
                    </div>
                  </Card>
                </List.Item>
              )}
            />
          ) : (
            <Empty description="还没有分身，创建一个吧" />
          )}
          </Spin>
        </div>
      </div>
    );
  }

  // 详情视图
  if (view === 'detail' && selectedAvatar) {
    return (
      <div className="avatar-page">
        <div className="avatar-detail">
          <div className="avatar-detail-header">
            <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>返回</Button>
            <Text strong style={{ fontSize: 16 }}>
              {selectedAvatar.name || '未命名分身'}
            </Text>
            {statusTag(selectedAvatar.status)}
            {selectedAvatar.status === 'completed' && (
              <>
                <Button
                  icon={<EditOutlined />}
                  onClick={handleOpenEdit}
                >
                  编辑
                </Button>
                <Button
                  icon={<SyncOutlined />}
                  loading={regenerating}
                  onClick={() => handleRegenerate()}
                >
                  重新生成
                </Button>
                <Button
                  type="primary"
                  icon={<MessageOutlined />}
                  onClick={handleEnterChat}
                >
                  开始聊天
                </Button>
              </>
            )}
            {selectedAvatar.status === 'failed' && (
              <Button
                type="primary"
                icon={<SyncOutlined />}
                loading={regenerating}
                onClick={() => handleRegenerate()}
              >
                重新生成
              </Button>
            )}
            <Button
              danger
              icon={<DeleteOutlined />}
              onClick={handleDelete}
            >
              删除
            </Button>
          </div>
          <div className="avatar-detail-content">
            <div className="avatar-detail-left">
              <Spin spinning={loading}>
                <AvatarProfileCard avatar={selectedAvatar} />
              </Spin>
            </div>
            <div className="avatar-detail-right">
              <AvatarMemoryPanel
                avatarName={selectedAvatar.name || '分身'}
                memories={memories}
                loading={memoriesLoading}
                reflecting={reflecting}
                onReflect={handleReflect}
              />
            </div>
          </div>
        </div>

        <Modal
          title="编辑分身画像"
          open={editModalOpen}
          onOk={handleEditSave}
          onCancel={() => setEditModalOpen(false)}
          confirmLoading={editSaving}
          okText="保存"
          cancelText="取消"
          width={600}
        >
          <Form form={editForm} layout="vertical">
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <Upload
                showUploadList={false}
                accept=".jpg,.jpeg,.png,.webp"
                beforeUpload={(file) => {
                  handleUploadAvatar(file as unknown as File);
                  return false;
                }}
              >
                <div style={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }}>
                  <AntAvatar
                    size={80}
                    src={getAvatarImageUrl(selectedAvatar?.avatar_url ?? null)}
                    icon={<UserOutlined />}
                  />
                  <div style={{
                    position: 'absolute', bottom: 0, right: 0,
                    background: '#1677ff', borderRadius: '50%',
                    width: 24, height: 24, display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <CameraOutlined style={{ color: '#fff', fontSize: 12 }} />
                  </div>
                </div>
              </Upload>
              <div style={{ marginTop: 4, color: '#999', fontSize: 12 }}>点击更换头像</div>
            </div>
            <Form.Item label="名称" name="name">
              <Input placeholder="分身名称" />
            </Form.Item>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
              <Form.Item label="性别" name="gender">
                <Select placeholder="选择性别" allowClear options={[
                  { label: '男', value: '男' },
                  { label: '女', value: '女' },
                  { label: '其他', value: '其他' },
                ]} />
              </Form.Item>
              <Form.Item label="出生日期" name="birthdate">
                <DatePicker style={{ width: '100%' }} placeholder="选择日期" />
              </Form.Item>
              <Form.Item label="国家" name="country">
                <Input placeholder="国家" />
              </Form.Item>
              <Form.Item label="地址" name="address">
                <Input placeholder="地址" />
              </Form.Item>
              <Form.Item label="语言" name="language">
                <Input placeholder="使用语言" />
              </Form.Item>
              <Form.Item label="教育背景" name="education">
                <Input placeholder="教育背景" />
              </Form.Item>
              <Form.Item label="职业" name="occupation">
                <Input placeholder="职业" />
              </Form.Item>
            </div>
            <Form.Item label="核心价值观" name="core_values">
              <Input.TextArea rows={2} placeholder="核心价值观" />
            </Form.Item>
            <Form.Item label="兴趣爱好" name="interests">
              <Input.TextArea rows={2} placeholder="兴趣爱好（逗号分隔）" />
            </Form.Item>
            <Form.Item label="描述" name="description">
              <Input.TextArea rows={3} placeholder="分身描述" />
            </Form.Item>

            <Divider>语言风格</Divider>
            <Form.Item label="说话风格" name="speaking_style">
              <Input.TextArea rows={2} placeholder="描述说话语气、用词习惯、句式特点" />
            </Form.Item>
            <Form.Item label="口头禅" name="catchphrases">
              <Input.TextArea rows={2} placeholder="口头禅（逗号分隔）" />
            </Form.Item>
            <Form.Item label="对话示例">
              <Form.List name="example_dialogues">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }) => (
                      <div key={key} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                        <Form.Item {...restField} name={[name, 'user']} noStyle>
                          <Input placeholder="用户说…" style={{ flex: 1 }} />
                        </Form.Item>
                        <Form.Item {...restField} name={[name, 'assistant']} noStyle>
                          <Input placeholder="分身回…" style={{ flex: 1 }} />
                        </Form.Item>
                        <MinusCircleOutlined onClick={() => remove(name)} style={{ marginTop: 8, color: '#999' }} />
                      </div>
                    ))}
                    <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                      添加对话示例
                    </Button>
                  </>
                )}
              </Form.List>
            </Form.Item>

            <Divider>大五人格</Divider>
            {BIG_FIVE_FIELDS.map(({ key, label, color }) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500, minWidth: 80 }}>{label} ({key})</span>
                  <Form.Item name={['big_five', key, 'desc']} noStyle>
                    <Input size="small" placeholder="描述" style={{ flex: 1 }} />
                  </Form.Item>
                </div>
                <Form.Item name={['big_five', key, 'score']} noStyle>
                  <Slider min={1} max={100} styles={{ track: { background: color } }} />
                </Form.Item>
              </div>
            ))}

            <Divider>Schwartz 价值观</Divider>
            {SCHWARTZ_FIELDS.map(({ key, label }) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500, minWidth: 50 }}>{label}</span>
                  <Form.Item name={['schwartz_values', key, 'desc']} noStyle>
                    <Input size="small" placeholder="描述" style={{ flex: 1 }} />
                  </Form.Item>
                </div>
                <Form.Item name={['schwartz_values', key, 'score']} noStyle>
                  <Slider min={1} max={100} />
                </Form.Item>
              </div>
            ))}
          </Form>
        </Modal>
      </div>
    );
  }

  // 聊天视图
  if (view === 'chat' && selectedAvatar) {
    return (
      <div className="avatar-page" style={{ padding: '8px 24px' }}>
        <div className="avatar-chat">
          {/* 头部 */}
          <div className="avatar-chat-header">
            <div className="avatar-chat-header-left">
              <Button size="small" icon={<ArrowLeftOutlined />} onClick={handleBackToDetail}>
                画像
              </Button>
              <Text strong>{selectedAvatar.name || '分身'}</Text>
            </div>
            <div className="avatar-chat-header-right">
              <Select
                size="small"
                value={chatSessionId}
                onChange={(v) => handleLoadHistory(v)}
                loading={sessionsLoading}
                style={{ width: 220 }}
                options={chatSessions.map((s, i) => ({
                  label: s.preview
                    ? `${s.preview.slice(0, 16)}${s.preview.length > 16 ? '...' : ''} (${s.message_count}条)`
                    : `新会话 ${chatSessions.length - i}`,
                  value: s.session_id,
                }))}
              />
              <Button size="small" onClick={handleNewSession}>
                新会话
              </Button>
              <Button
                size="small"
                icon={<ReloadOutlined />}
                loading={reflecting}
                onClick={handleReflect}
              >
                反思
              </Button>
            </div>
          </div>

          {/* 消息列表 */}
          <div className="avatar-chat-messages">
            {chatMessages.length === 0 && (
              <Empty description="发送消息开始对话" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`avatar-chat-message ${msg.role}`}>
                <AntAvatar
                  size={32}
                  src={msg.role === 'assistant'
                    ? getAvatarImageUrl(selectedAvatar?.avatar_url ?? null)
                    : getUserAvatarUrl(user?.avatar ?? null)}
                  icon={msg.role === 'assistant' ? <RobotOutlined /> : <UserOutlined />}
                />
                <div className="avatar-chat-bubble">
                  {msg.content || (msg.role === 'assistant' ? '...' : '')}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* 输入区域 */}
          <div className="avatar-chat-input">
            <Input.TextArea
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入消息... (Ctrl+Enter 发送)"
              autoSize={{ minRows: 1, maxRows: 4 }}
              disabled={chatSending}
              style={{ flex: 1 }}
            />
            <Button
              type="primary"
              onClick={handleSend}
              loading={chatSending}
              disabled={!chatInput.trim()}
            >
              发送
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default AvatarPage;

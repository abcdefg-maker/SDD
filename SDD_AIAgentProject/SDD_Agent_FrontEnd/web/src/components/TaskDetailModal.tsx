import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Tabs, Tag, Button, Space, message, Spin } from 'antd';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';
import type { TaskDetail } from '../types/task';
import { parseProgress } from '../types/task';
import { getTaskDetail, updateTask, moveTask, triggerTaskRun } from '../api/task';

interface Props {
  filename: string;
  onClose: () => void;
  onUpdated: () => void;
}

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  checking: { text: '待审查', color: 'orange' },
  pending: { text: '待执行', color: 'blue' },
  running: { text: '进行中', color: 'cyan' },
  success: { text: '已完成', color: 'green' },
  failed: { text: '失败', color: 'red' },
};

const TaskDetailModal: React.FC<Props> = ({ filename, onClose, onUpdated }) => {
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      const data = await getTaskDetail(filename);
      setDetail(data);
      setEditContent(data.content);
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '获取详情失败');
    } finally {
      setLoading(false);
    }
  }, [filename]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateTask(filename, { content: editContent });
      message.success('保存成功');
      fetchDetail();
      onUpdated();
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (targetStatus: string) => {
    try {
      await moveTask(filename, { target_status: targetStatus });
      message.success('移动成功');
      onUpdated();
      onClose();
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '移动失败');
    }
  };

  const handleTriggerRun = async () => {
    try {
      await triggerTaskRun({ filename });
      message.success('已触发执行');
      onUpdated();
      onClose();
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : '触发执行失败');
    }
  };

  const statusConfig = detail ? STATUS_LABELS[detail.status] : null;

  const renderFooter = () => {
    if (!detail) return null;
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
        <Space>
          {detail.status === 'pending' && (
            <Button type="primary" onClick={handleTriggerRun}>
              执行任务
            </Button>
          )}
          {detail.status === 'checking' && (
            <Button onClick={() => handleMove('pending')}>
              审批通过 → 待执行
            </Button>
          )}
          {detail.status === 'failed' && (
            <Button onClick={() => handleMove('pending')}>
              重新排队 → 待执行
            </Button>
          )}
        </Space>
        <Space>
          {detail.status !== 'success' && detail.status !== 'running' && (
            <>
              <Button onClick={() => handleMove('success')} style={{ color: '#52c41a', borderColor: '#52c41a' }}>
                标记完成
              </Button>
              <Button onClick={() => handleMove('failed')} danger>
                标记失败
              </Button>
            </>
          )}
        </Space>
      </div>
    );
  };

  return (
    <Modal
      open
      onCancel={onClose}
      width={900}
      title={detail?.title || '任务详情'}
      footer={renderFooter()}
      className="task-detail-modal"
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : detail ? (
        <>
          <div className="task-detail-meta">
            {statusConfig && <Tag color={statusConfig.color}>{statusConfig.text}</Tag>}
            {detail.metadata.type && <Tag>{detail.metadata.type}</Tag>}
            {detail.metadata.deploy !== undefined && <Tag color={detail.metadata.deploy ? 'volcano' : 'default'}>部署: {detail.metadata.deploy ? '是' : '否'}</Tag>}
            {(() => {
              const p = parseProgress(detail.progress);
              return p && p.total > 0 ? (
                <Tag color="processing">
                  进度: {p.done}/{p.total}
                </Tag>
              ) : null;
            })()}
            {detail.metadata.created_at && (
              <Tag>{detail.metadata.created_at}</Tag>
            )}
            {detail.metadata.test_result && (
              <Tag color={detail.metadata.test_result === 'passed' ? 'green' : 'red'}>
                测试: {detail.metadata.test_result}
              </Tag>
            )}
            {detail.metadata.current_phase && (
              <Tag color="purple">阶段: {detail.metadata.current_phase}</Tag>
            )}
            {detail.metadata.execution_time && (
              <Tag>耗时: {detail.metadata.execution_time}</Tag>
            )}
          </div>
          {(detail.metadata.started_at || detail.metadata.finished_at) && (
            <div className="task-detail-meta" style={{ marginTop: 4 }}>
              {detail.metadata.started_at && (
                <Tag color="default">开始: {detail.metadata.started_at}</Tag>
              )}
              {detail.metadata.finished_at && (
                <Tag color="default">结束: {detail.metadata.finished_at}</Tag>
              )}
            </div>
          )}

          <Tabs
            items={[
              {
                key: 'view',
                label: '查看',
                children: (
                  <div className="task-detail-content">
                    <ReactMarkdown rehypePlugins={[rehypeRaw]} remarkPlugins={[remarkGfm]}>{detail.content}</ReactMarkdown>
                  </div>
                ),
              },
              {
                key: 'edit',
                label: '编辑',
                children: (
                  <>
                    <div style={{ marginBottom: 8, textAlign: 'right' }}>
                      <Button
                        type="primary"
                        size="small"
                        loading={saving}
                        onClick={handleSave}
                        disabled={editContent === detail.content}
                      >
                        保存
                      </Button>
                    </div>
                    <div className="task-editor-container">
                      <textarea
                        className="task-editor-textarea"
                        value={editContent}
                        onChange={e => setEditContent(e.target.value)}
                      />
                      <div className="task-editor-preview task-detail-content">
                        <ReactMarkdown rehypePlugins={[rehypeRaw]} remarkPlugins={[remarkGfm]}>{editContent}</ReactMarkdown>
                      </div>
                    </div>
                  </>
                ),
              },
            ]}
          />
        </>
      ) : null}
    </Modal>
  );
};

export default TaskDetailModal;

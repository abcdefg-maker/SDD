import React from 'react';
import { Tag, Progress } from 'antd';
import type { TaskCardItem } from '../types/task';
import { parseProgress } from '../types/task';

interface Props {
  tasks: TaskCardItem[];
  onCardClick: (filename: string) => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  checking: { label: '待审查', color: '#fa8c16' },
  pending: { label: '待执行', color: '#1890ff' },
  running: { label: '进行中', color: '#13c2c2' },
  success: { label: '已完成', color: '#52c41a' },
  failed: { label: '失败', color: '#f5222d' },
};

const TYPE_COLORS: Record<string, string> = {
  feature: 'blue',
  fix: 'red',
  optimize: 'orange',
  refactor: 'purple',
  chore: 'default',
  hotfix: 'magenta',
  'doc-only': 'cyan',
};

const COLUMN_ORDER = ['checking', 'pending', 'running', 'success', 'failed'] as const;

const TaskKanbanBoard: React.FC<Props> = ({ tasks, onCardClick }) => {
  const grouped = COLUMN_ORDER.reduce<Record<string, TaskCardItem[]>>((acc, status) => {
    acc[status] = tasks.filter(t => t.status === status);
    return acc;
  }, {} as Record<string, TaskCardItem[]>);

  return (
    <div className="kanban-board">
      {COLUMN_ORDER.map(status => {
        const config = STATUS_CONFIG[status];
        const items = grouped[status];
        return (
          <div key={status} className={`kanban-column ${status}`}>
            <div className="kanban-column-header">
              <span>{config.label}</span>
              <span className="count">{items.length}</span>
            </div>
            <div className="kanban-column-body">
              {items.map(task => (
                <div
                  key={task.filename}
                  className="kanban-card"
                  onClick={() => onCardClick(task.filename)}
                >
                  <div className="kanban-card-title">{task.title}</div>
                  <div className="kanban-card-meta">
                    {task.type && (
                      <Tag
                        color={TYPE_COLORS[task.type] || 'default'}
                        style={{ fontSize: 11, lineHeight: '18px', padding: '0 4px' }}
                      >
                        {task.type}
                      </Tag>
                    )}
                    {(() => {
                      const p = parseProgress(task.progress);
                      return p && p.total > 0 ? (
                        <Progress
                          percent={Math.round((p.done / p.total) * 100)}
                          size="small"
                          style={{ width: 80 }}
                          strokeColor={config.color}
                        />
                      ) : null;
                    })()}
                  </div>
                  {task.created_at && (
                    <div className="kanban-card-time">{task.created_at}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TaskKanbanBoard;

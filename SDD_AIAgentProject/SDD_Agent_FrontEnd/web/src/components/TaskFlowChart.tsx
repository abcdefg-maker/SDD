import React, { useMemo } from 'react';
import { Tag } from 'antd';
import type { TaskCardItem } from '../types/task';
import { parseProgress } from '../types/task';

interface Props {
  tasks: TaskCardItem[];
  onCardClick: (filename: string) => void;
}

const PIPELINE_STAGES = [
  { key: 'checking', label: '待审查', color: '#fa8c16' },
  { key: 'pending', label: '待执行', color: '#1890ff' },
  { key: 'tester', label: 'Tester', color: '#722ed1', isStage: true },
  { key: 'developer', label: 'Developer', color: '#722ed1', isStage: true },
  { key: 'deployer', label: 'Deployer', color: '#722ed1', isStage: true },
  { key: 'success', label: '已完成', color: '#52c41a' },
  { key: 'failed', label: '失败', color: '#f5222d' },
];

const NODE_WIDTH = 120;
const NODE_HEIGHT = 44;
const GAP = 60;
const TOP = 40;

const TaskFlowChart: React.FC<Props> = ({ tasks, onCardClick }) => {
  // running 任务的执行阶段高亮
  const runningTasks = useMemo(() => tasks.filter(t => t.status === 'running'), [tasks]);

  const totalWidth = PIPELINE_STAGES.length * (NODE_WIDTH + GAP) - GAP;

  return (
    <div className="flow-chart-container" style={{ padding: 24 }}>
      {/* 流程节点 */}
      <svg width="100%" height={TOP + NODE_HEIGHT + 20} viewBox={`0 0 ${totalWidth + 40} ${TOP + NODE_HEIGHT + 20}`}>
        {PIPELINE_STAGES.map((stage, i) => {
          const x = 20 + i * (NODE_WIDTH + GAP);
          const isActive = stage.key === 'running'
            ? runningTasks.length > 0
            : tasks.some(t => t.status === stage.key);
          const isRunningStage = stage.isStage && runningTasks.length > 0;

          return (
            <g key={stage.key}>
              {/* 连接线 */}
              {i > 0 && (
                <line
                  x1={20 + (i - 1) * (NODE_WIDTH + GAP) + NODE_WIDTH}
                  y1={TOP + NODE_HEIGHT / 2}
                  x2={x}
                  y2={TOP + NODE_HEIGHT / 2}
                  stroke={isActive || isRunningStage ? stage.color : 'rgba(255,255,255,0.15)'}
                  strokeWidth={2}
                  markerEnd={isActive || isRunningStage ? undefined : undefined}
                />
              )}
              {/* 分叉线：从 deployer 到 failed */}
              {stage.key === 'failed' && (
                <line
                  x1={20 + 4 * (NODE_WIDTH + GAP) + NODE_WIDTH / 2}
                  y1={TOP + NODE_HEIGHT}
                  x2={x + NODE_WIDTH / 2}
                  y2={TOP}
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth={1}
                  strokeDasharray="4"
                />
              )}
              {/* 节点 */}
              <rect
                x={x}
                y={TOP}
                width={NODE_WIDTH}
                height={NODE_HEIGHT}
                rx={stage.isStage ? 22 : 6}
                fill={isActive || isRunningStage ? stage.color + '20' : 'rgba(255,255,255,0.04)'}
                stroke={isActive || isRunningStage ? stage.color : 'rgba(255,255,255,0.15)'}
                strokeWidth={isActive || isRunningStage ? 2 : 1}
              />
              <text
                x={x + NODE_WIDTH / 2}
                y={TOP + NODE_HEIGHT / 2 + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isActive || isRunningStage ? stage.color : 'rgba(255,255,255,0.45)'}
                fontSize={13}
                fontWeight={isActive ? 600 : 400}
              >
                {stage.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* 任务列表 */}
      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {tasks.map(task => (
          <div
            key={task.filename}
            onClick={() => onCardClick(task.filename)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 12px',
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 6,
              cursor: 'pointer',
              borderLeft: `3px solid ${
                PIPELINE_STAGES.find(s => s.key === task.status)?.color || '#666'
              }`,
            }}
          >
            <Tag
              color={PIPELINE_STAGES.find(s => s.key === task.status)?.color}
              style={{ fontSize: 11, margin: 0 }}
            >
              {task.status}
            </Tag>
            <span style={{ flex: 1, color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
              {task.title}
            </span>
            {(() => {
              const p = parseProgress(task.progress);
              return p && p.total > 0 ? (
                <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                  {p.done}/{p.total}
                </span>
              ) : null;
            })()}
            {task.created_at && (
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11 }}>
                {task.created_at}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TaskFlowChart;

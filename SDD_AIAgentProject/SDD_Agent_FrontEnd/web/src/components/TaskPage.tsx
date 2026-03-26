import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Radio, Spin, Empty } from 'antd';
import type { TaskCardItem } from '../types/task';
import { listTasks } from '../api/task';
import TaskKanbanBoard from './TaskKanbanBoard';
import TaskFlowChart from './TaskFlowChart';
import TaskDetailModal from './TaskDetailModal';
import './TaskPage.css';

type ViewType = 'kanban' | 'flow';

const TaskPage: React.FC = () => {
  const [tasks, setTasks] = useState<TaskCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<ViewType>('kanban');
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  const hasRunningTasks = useMemo(
    () => tasks.some(t => t.status === 'running'),
    [tasks],
  );

  const fetchTasks = useCallback(async () => {
    try {
      const data = await listTasks();
      setTasks(data.tasks);
    } catch {
      // 静默失败，保留上次数据
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
    const id = setInterval(fetchTasks, hasRunningTasks ? 5000 : 30000);
    return () => clearInterval(id);
  }, [fetchTasks, hasRunningTasks]);

  const handleCardClick = useCallback((filename: string) => {
    setSelectedTask(filename);
  }, []);

  const handleModalClose = useCallback(() => {
    setSelectedTask(null);
  }, []);

  const handleTaskUpdated = useCallback(() => {
    fetchTasks();
  }, [fetchTasks]);

  if (loading) {
    return (
      <div className="task-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="task-page">
      <div className="task-page-header">
        <h2>任务面板</h2>
        <Radio.Group
          value={activeView}
          onChange={e => setActiveView(e.target.value)}
          buttonStyle="solid"
          size="small"
        >
          <Radio.Button value="kanban">看板</Radio.Button>
          <Radio.Button value="flow">流程图</Radio.Button>
        </Radio.Group>
      </div>

      <div className="task-page-body">
        {tasks.length === 0 ? (
          <Empty description="暂无任务" style={{ marginTop: 100 }} />
        ) : activeView === 'kanban' ? (
          <TaskKanbanBoard tasks={tasks} onCardClick={handleCardClick} />
        ) : (
          <TaskFlowChart tasks={tasks} onCardClick={handleCardClick} />
        )}
      </div>

      {selectedTask && (
        <TaskDetailModal
          filename={selectedTask}
          onClose={handleModalClose}
          onUpdated={handleTaskUpdated}
        />
      )}
    </div>
  );
};

export default TaskPage;

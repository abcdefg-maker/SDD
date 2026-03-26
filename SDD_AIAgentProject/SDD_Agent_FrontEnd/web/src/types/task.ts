// 任务卡片（对齐后端 YAML frontmatter 12 个标准字段）
export interface TaskCardItem {
  filename: string;
  title: string;
  status: 'checking' | 'pending' | 'running' | 'success' | 'failed';
  type: string | null;
  source: string | null;
  deploy: boolean;
  related_docs: string[];
  created_at: string | null;
  create_duration: string | null;
  current_phase: string | null;
  started_at: string | null;
  finished_at: string | null;
  execution_time: string | null;
  test_result: string | null;
  progress: string | null;              // "5/8" 格式
}

// 任务列表响应
export interface TaskListResponse {
  tasks: TaskCardItem[];
}

// 任务详情
export interface TaskDetail {
  filename: string;
  status: string;
  title: string;
  content: string;
  metadata: Record<string, any>;        // frontmatter 解析后的完整 dict
  progress: string | null;              // "5/8" 格式
}

// 解析 progress 字符串 "5/8" 为 { done, total }
export function parseProgress(progress: string | null): { done: number; total: number } | null {
  if (!progress) return null;
  const parts = progress.split('/');
  if (parts.length !== 2) return null;
  const done = Number(parts[0]);
  const total = Number(parts[1]);
  if (isNaN(done) || isNaN(total)) return null;
  return { done, total };
}

// 更新任务请求
export interface UpdateTaskRequest {
  content: string;
}

// 移动任务请求
export interface MoveTaskRequest {
  target_status: string;
}

// 触发执行请求
export interface TriggerRunRequest {
  filename: string;
}

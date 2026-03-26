// 大五人格维度
export interface BigFiveDimension {
  score: number;
  desc: string;
}

// 大五人格
export interface BigFive {
  O: BigFiveDimension; // 开放性
  C: BigFiveDimension; // 尽责性
  E: BigFiveDimension; // 外向性
  A: BigFiveDimension; // 宜人性
  N: BigFiveDimension; // 神经质
}

// Schwartz 价值观维度
export interface SchwartzDimension {
  score: number;
  desc: string;
}

// Schwartz 价值观
export interface SchwartzValues {
  self_direction?: SchwartzDimension;
  stimulation?: SchwartzDimension;
  hedonism?: SchwartzDimension;
  achievement?: SchwartzDimension;
  power?: SchwartzDimension;
  security?: SchwartzDimension;
  conformity?: SchwartzDimension;
  tradition?: SchwartzDimension;
  benevolence?: SchwartzDimension;
  universalism?: SchwartzDimension;
}

// 对话示例
export interface ExampleDialogue {
  user: string;
  assistant: string;
}

// 分身画像
export interface AvatarProfile {
  id: number;
  user_id: string;
  role_id: string;
  version: string;
  name: string | null;
  gender: string | null;
  birthdate: string | null;
  country: string | null;
  address: string | null;
  language: string | null;
  education: string | null;
  occupation: string | null;
  big_five: BigFive | null;
  schwartz_values: SchwartzValues | null;
  core_values: string | null;
  interests: string | null;
  speaking_style: string | null;
  catchphrases: string | null;
  example_dialogues: ExampleDialogue[] | null;
  avatar_url: string | null;
  description: string | null;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  created_at: string | null;
  updated_at: string | null;
}

// 聊天历史条目
export interface ChatHistoryItem {
  id: number;
  role_id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string | null;
}

// 创建分身请求
export interface CreateAvatarRequest {
  description: string;
}

// 创建分身响应
export interface CreateAvatarResponse {
  role_id: string;
  status: string;
  message: string;
}

// 更新分身请求
export interface UpdateAvatarRequest {
  name?: string;
  gender?: string;
  birthdate?: string;
  country?: string;
  address?: string;
  language?: string;
  education?: string;
  occupation?: string;
  core_values?: string;
  interests?: string;
  description?: string;
  big_five?: BigFive;
  schwartz_values?: SchwartzValues;
  speaking_style?: string;
  catchphrases?: string;
  example_dialogues?: ExampleDialogue[];
}

// 重新生成画像请求
export interface RegenerateAvatarRequest {
  description?: string;
}

// 重新生成画像响应
export interface RegenerateAvatarResponse {
  role_id: string;
  status: string;
  message: string;
}

// 聊天会话
export interface ChatSession {
  session_id: string;
  last_time: string | null;
  message_count: number;
  preview: string;
}

// 聊天请求
export interface AvatarChatRequest {
  role_id: string;
  session_id: string;
  message: string;
}

// 反思请求
export interface ReflectRequest {
  role_id: string;
}

// 记忆条目
export interface MemoryItem {
  id: number;
  memory: string;
  importance: number;
  repeat_count: number;
  created_at: string | null;
  updated_at?: string | null;
}

// 分身记忆响应
export interface AvatarMemories {
  long_term: MemoryItem[];
  historical: MemoryItem[];
}

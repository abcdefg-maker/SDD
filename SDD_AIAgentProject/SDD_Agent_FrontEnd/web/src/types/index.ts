// 消息类型
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// 会话类型
export interface Session {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

// 游戏分类
export interface GameCategorize {
  categorize_code: string;
  categorize_name: string;
  categorize_icon: string;
  categorize_icon_url?: string;
}

// 游戏模版
export interface GameTemplate {
  template_code: string;
  template_name: string;
  categorize_code: string;
  template_icon: string;
  template_icon_url?: string;
}

// 广告游戏
export interface AdGame {
  game_code: string;
  game_name: string;
  game_icon: string;
  game_icon_url?: string;
}

// 游戏配置
export interface GameConfig {
  game_categorizes: GameCategorize[];
  game_templates: GameTemplate[];
  ad_games: AdGame[];
}

// 聊天请求
export interface ChatRequest {
  session_id: string;
  message: string;
  user_context?: string;
}

// 生成标题请求
export interface GenerateTitleRequest {
  message: string;
}

// 用户选择的配置
export interface UserSelection {
  categorize?: GameCategorize;
  template?: GameTemplate;
  adGame?: AdGame;
}
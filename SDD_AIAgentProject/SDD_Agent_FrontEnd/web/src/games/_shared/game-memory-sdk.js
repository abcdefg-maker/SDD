/**
 * GameMemorySDK — 游戏记忆数据采集 SDK
 *
 * 功能：事件缓冲 + 批量上报 + 自动重试 + 无 token 静默跳过
 * 大小：~2KB，零外部依赖
 * 后端：Avatar API (8485) POST /avatar/game-event
 *
 * 用法：
 *   const sdk = new GameMemorySDK('survivor', 'survivor');
 *   sdk.startSession();
 *   sdk.track('game_start', { is_retry: false });
 *   sdk.track('level_pass', { level: 3, hp: 80, damage: 35, ... });
 *   sdk.track('game_end', { result: 'death', level: 7, kills: 48, hit_count: 15 });
 *   sdk.destroy(); // 组件卸载时调用
 */

const FLUSH_INTERVAL = 5000;  // 5 秒批量上报
const MAX_BUFFER_SIZE = 50;   // 缓冲区满时立即上报
const MAX_RETRIES = 3;

class GameMemorySDK {
  /**
   * @param {string} gameId - 游戏标识 (如 'survivor')
   * @param {string} gameType - 游戏类型 (如 'survivor')
   * @param {object} [options] - 可选配置
   * @param {function} [options.fetch] - 自定义 fetch 函数（测试注入用）
   * @param {object} [options.localStorage] - 自定义 localStorage（测试注入用）
   * @param {string} [options.apiBase] - 自定义 API 基地址（测试注入用）
   */
  constructor(gameId, gameType, { fetch: fetchFn, localStorage: ls, apiBase } = {}) {
    this.gameId = gameId;
    this.gameType = gameType;
    this.gameSessionId = null;
    this._buffer = [];
    this._retryCount = 0;
    this._fetch = fetchFn || globalThis.fetch;
    this._localStorage = ls || globalThis.localStorage;
    this._apiBase = apiBase || (typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_AVATAR_API_BASE
      : '') || '';
    this._timer = setInterval(() => this.flush(), FLUSH_INTERVAL);

    // 上一局数据（用于重玩时的 game_start）
    this._lastGameData = null;
  }

  /**
   * 开始新的游戏 session，生成唯一 session ID
   */
  startSession() {
    this.gameSessionId = 'session-' + Math.random().toString(36).slice(2, 10);
  }

  /**
   * 追踪游戏事件，推入缓冲区
   * @param {string} eventType - 事件类型 (game_start / level_pass / game_end)
   * @param {object} eventData - 事件数据
   */
  track(eventType, eventData) {
    this._buffer.push({
      game_id: this.gameId,
      game_type: this.gameType,
      game_session_id: this.gameSessionId,
      event_type: eventType,
      event_data: eventData,
    });
    if (this._buffer.length >= MAX_BUFFER_SIZE) {
      this.flush();
    }
  }

  /**
   * 批量上报缓冲区中的事件
   * 无 token 时静默跳过（不发请求、不报错、事件保留缓冲区）
   */
  async flush() {
    if (this._buffer.length === 0) return;

    const token = this._localStorage.getItem('airvana_token');
    // 无 token 时静默跳过，事件保留缓冲区
    if (!token) {
      return;
    }

    const events = this._buffer.splice(0);

    try {
      const response = await this._fetch(`${this._apiBase}/avatar/game-event`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ events }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      this._retryCount = 0;
    } catch (err) {
      // 上报失败：放回缓冲区，下次重试
      if (this._retryCount < MAX_RETRIES) {
        this._buffer.unshift(...events);
        this._retryCount++;
      } else {
        // 超过重试次数，丢弃事件避免内存泄漏
        this._retryCount = 0;
      }
    }
  }

  /**
   * 销毁实例：停止定时器 + 刷新剩余事件
   * 组件卸载时必须调用
   */
  destroy() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this.flush();
  }
}

export default GameMemorySDK;
export { GameMemorySDK };

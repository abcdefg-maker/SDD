/**
 * GameAnalytics — 轻量级游戏数据收集 SDK
 *
 * 功能：事件缓冲 + 批量上报 + 自动重试
 * 大小：~2KB，零外部依赖
 *
 * 用法：
 *   const analytics = new GameAnalytics('happyxiaoxiao6', userId);
 *   analytics.trackLevelStart('1');
 *   analytics.trackLevelComplete('1', 1200, 45);
 *   analytics.trackLevelFail('2', 'timeout', 60);
 *   analytics.trackGameOver(5600, 8, 320);
 *   analytics.destroy(); // 组件卸载时调用
 */

const API_BASE = import.meta.env.VITE_API_BASE || '';
const FLUSH_INTERVAL = 5000; // 5 秒批量上报
const MAX_BUFFER_SIZE = 50;  // 缓冲区满时立即上报
const MAX_RETRIES = 3;

function generateSessionId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class GameAnalytics {
  /**
   * @param {string} gameId - 游戏标识
   * @param {number|string|null} userId - 用户 ID（可为空）
   */
  constructor(gameId, userId = null) {
    this.gameId = gameId;
    this.userId = userId;
    this.sessionId = generateSessionId();
    this._buffer = [];
    this._retryCount = 0;
    this._timer = setInterval(() => this.flush(), FLUSH_INTERVAL);
  }

  // ========== 标准事件 ==========

  trackLevelStart(levelId) {
    this._push('level_start', { levelId: String(levelId) });
  }

  trackLevelComplete(levelId, score, timeSpent) {
    this._push('level_complete', {
      levelId: String(levelId),
      score: Number(score),
      timeSpent: Number(timeSpent),
    });
  }

  trackLevelFail(levelId, reason, timeSpent) {
    this._push('level_fail', {
      levelId: String(levelId),
      reason: String(reason),
      timeSpent: Number(timeSpent),
    });
  }

  trackLevelRetry(levelId, retryCount) {
    this._push('level_retry', {
      levelId: String(levelId),
      retryCount: Number(retryCount),
    });
  }

  trackGameOver(score, level, playTime) {
    this._push('game_over', {
      score: Number(score),
      level: Number(level),
      playTime: Number(playTime),
    });
  }

  /**
   * 通用自定义事件
   * @param {string} eventName - 事件名称
   * @param {object} data - 事件数据
   */
  track(eventName, data = {}) {
    this._push(eventName, data);
  }

  // ========== 内部方法 ==========

  _push(eventType, eventData) {
    this._buffer.push({
      event_type: eventType,
      event_data: eventData,
      client_timestamp: Date.now(),
    });
    if (this._buffer.length >= MAX_BUFFER_SIZE) {
      this.flush();
    }
  }

  async flush() {
    if (this._buffer.length === 0) return;

    const events = this._buffer.splice(0);
    const token = localStorage.getItem('airvana_token');

    try {
      const response = await fetch(`${API_BASE}/game-analytics/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          game_id: this.gameId,
          session_id: this.sessionId,
          events,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      this._retryCount = 0;
    } catch (err) {
      // 上报失败：放回缓冲区，下次重试
      console.warn(`[GameAnalytics] 上报失败: ${err.message}`);
      if (this._retryCount < MAX_RETRIES) {
        this._buffer.unshift(...events);
        this._retryCount++;
      } else {
        // 超过重试次数，丢弃事件避免内存泄漏
        console.warn(`[GameAnalytics] 超过最大重试次数，丢弃 ${events.length} 个事件`);
        this._retryCount = 0;
      }
    }
  }

  /**
   * 销毁实例：停止定时器 + 刷新剩余事件
   */
  destroy() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this.flush();
  }
}

export default GameAnalytics;
export { GameAnalytics, generateSessionId };

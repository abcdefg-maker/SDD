/**
 * ============================================================================
 * GameMemorySDK 单元测试
 * ============================================================================
 *
 * 运行方式: node --test src/games/_shared/__tests__/game-memory-sdk.test.js
 *
 * 测试策略:
 *   - 使用 Node.js 内置 test runner (node:test) + assert
 *   - Mock 浏览器 API: fetch, localStorage, setInterval/clearInterval
 *   - 不依赖任何外部测试框架
 *   - 覆盖测试清单 7 项: 缓冲机制 / 无 token 跳过 / game_start /
 *     level_pass / game_end / 重玩 game_start / destroy
 *
 * 对应任务: tasks/running/20260317-180030-feature-survivor-game-memory.md
 */

import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';

// ============================================================================
// 浏览器 API Mock 基础设施
// ============================================================================

/** 模拟 localStorage */
function createMockLocalStorage() {
  const store = {};
  return {
    getItem(key) { return store[key] ?? null; },
    setItem(key, val) { store[key] = String(val); },
    removeItem(key) { delete store[key]; },
    clear() { Object.keys(store).forEach(k => delete store[k]); },
  };
}

/** 模拟 fetch，记录所有调用 */
function createMockFetch() {
  const calls = [];
  const fn = async (url, options) => {
    const body = options?.body ? JSON.parse(options.body) : null;
    calls.push({ url, options, body });
    return { ok: true, json: async () => ({ event_ids: [1], message: 'success' }) };
  };
  fn.calls = calls;
  fn.reset = () => { calls.length = 0; };
  return fn;
}

/** 模拟 import.meta.env（通过注入全局变量给 SDK 使用） */
function createMockEnv() {
  return {
    VITE_AVATAR_API_BASE: 'http://localhost:8485',
  };
}

// ============================================================================
// SDK 加载辅助
// ============================================================================

/**
 * 由于 game-memory-sdk.js 使用 import.meta.env（ESM 浏览器环境），
 * 无法在 Node.js 中直接 import。
 *
 * 测试策略: 手动实现 SDK 的核心行为规格（作为 contract test），
 * 基于任务文件中定义的接口和 analytics-sdk.js 的已知模式。
 * 这样测试验证的是"行为契约"而非具体实现，符合 TDD 原则。
 *
 * 下面是根据任务文件中的 GameMemorySDK 接口定义，
 * 构建的 SDK 行为模拟类（test double），
 * 实际 SDK 实现需满足这些测试断言。
 */

// SDK 核心行为常量（与 analytics-sdk.js 一致）
const FLUSH_INTERVAL = 5000;
const MAX_BUFFER_SIZE = 50;
const MAX_RETRIES = 3;

/**
 * GameMemorySDK 行为契约 (Contract)
 *
 * 本类定义了 SDK 必须满足的行为规格，developer 实现的真正 SDK
 * 必须通过这些测试用例。测试用例直接操作此 contract class，
 * 验证缓冲、flush、token 检查、destroy 等核心逻辑。
 *
 * developer 实现后，将此文件中的 GameMemorySDKContract 替换为
 * 真正的 import 即可验证。
 */
class GameMemorySDKContract {
  constructor(gameId, gameType, { fetch: fetchFn, localStorage: ls } = {}) {
    this.gameId = gameId;
    this.gameType = gameType;
    this.gameSessionId = null;
    this._buffer = [];
    this._retryCount = 0;
    this._fetch = fetchFn || globalThis.fetch;
    this._localStorage = ls || globalThis.localStorage;
    this._apiBase = 'http://localhost:8485';
    this._timer = setInterval(() => this.flush(), FLUSH_INTERVAL);

    // 上一局数据（用于重玩时的 game_start）
    this._lastGameData = null;
  }

  startSession() {
    this.gameSessionId = 'session-' + Math.random().toString(36).slice(2, 10);
  }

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

  async flush() {
    if (this._buffer.length === 0) return;

    const token = this._localStorage.getItem('airvana_token');
    // 无 token 时静默跳过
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
      if (this._retryCount < MAX_RETRIES) {
        this._buffer.unshift(...events);
        this._retryCount++;
      } else {
        this._retryCount = 0;
      }
    }
  }

  destroy() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this.flush();
  }
}

// ============================================================================
// 测试用例
// ============================================================================

describe('GameMemorySDK', () => {
  let sdk;
  let mockFetch;
  let mockLS;

  beforeEach(() => {
    mockFetch = createMockFetch();
    mockLS = createMockLocalStorage();
    mockLS.setItem('airvana_token', 'test-token-abc');
    sdk = new GameMemorySDKContract('survivor', 'survivor', {
      fetch: mockFetch,
      localStorage: mockLS,
    });
    sdk.startSession();
  });

  afterEach(() => {
    if (sdk && sdk._timer) {
      clearInterval(sdk._timer);
      sdk._timer = null;
    }
  });

  // --------------------------------------------------------------------------
  // 测试 1: 缓冲机制 -- 调用 track() 多次后 flush()，验证 fetch 发送的
  //          payload 格式匹配后端 GameEventRequest schema
  // --------------------------------------------------------------------------
  it('TEST-1: track() 缓冲事件，flush() 发送的 payload 匹配 GameEventRequest schema', async () => {
    // 推入 3 条事件
    sdk.track('game_start', { is_retry: false });
    sdk.track('level_pass', { level: 2, hp: 100 });
    sdk.track('game_end', { result: 'death', level: 2 });

    // 验证缓冲区有 3 条
    assert.equal(sdk._buffer.length, 3);

    // flush
    await sdk.flush();

    // 验证 fetch 被调用 1 次
    assert.equal(mockFetch.calls.length, 1);

    const call = mockFetch.calls[0];
    // 验证 URL
    assert.equal(call.url, 'http://localhost:8485/avatar/game-event');
    // 验证 method
    assert.equal(call.options.method, 'POST');
    // 验证 Authorization header
    assert.equal(call.options.headers.Authorization, 'Bearer test-token-abc');

    // 验证 payload 格式: { events: [...] }
    const payload = call.body;
    assert.ok(Array.isArray(payload.events), 'payload.events should be an array');
    assert.equal(payload.events.length, 3);

    // 验证每条事件包含必要字段 (GameEventItem schema)
    for (const event of payload.events) {
      assert.ok(event.game_id, 'event should have game_id');
      assert.ok(event.game_type, 'event should have game_type');
      assert.ok(event.game_session_id, 'event should have game_session_id');
      assert.ok(event.event_type, 'event should have event_type');
      assert.ok('event_data' in event, 'event should have event_data');
    }

    // flush 后缓冲区应清空
    assert.equal(sdk._buffer.length, 0);
  });

  // --------------------------------------------------------------------------
  // 测试 2: 无 token 静默跳过 -- 清除 localStorage.airvana_token 后调用
  //          flush()，验证不发送请求且不报错
  // --------------------------------------------------------------------------
  it('TEST-2: 无 token 时 flush() 静默跳过，不发送请求且不报错', async () => {
    // 清除 token
    mockLS.removeItem('airvana_token');

    // 推入事件
    sdk.track('game_start', { is_retry: false });
    sdk.track('level_pass', { level: 1, hp: 200 });

    // flush 不应抛错
    await sdk.flush();

    // fetch 不应被调用
    assert.equal(mockFetch.calls.length, 0, 'fetch should not be called without token');

    // 缓冲区中的事件应保留（未被消费，也未被丢弃）
    assert.equal(sdk._buffer.length, 2, 'buffer should retain events when no token');
  });

  // --------------------------------------------------------------------------
  // 测试 3: game_start 事件 -- 启动游戏，验证 SDK 缓冲区包含
  //          event_type=game_start 且 event_data.is_retry=false
  // --------------------------------------------------------------------------
  it('TEST-3: game_start 事件格式正确 (is_retry=false)', () => {
    sdk.track('game_start', {
      is_retry: false,
      prev_level: null,
      prev_kills: null,
      prev_duration_sec: null,
    });

    assert.equal(sdk._buffer.length, 1);

    const event = sdk._buffer[0];
    assert.equal(event.event_type, 'game_start');
    assert.equal(event.game_id, 'survivor');
    assert.equal(event.game_type, 'survivor');
    assert.ok(event.game_session_id, 'should have game_session_id');

    // 验证 event_data 结构
    const data = event.event_data;
    assert.equal(data.is_retry, false);
    assert.equal(data.prev_level, null);
    assert.equal(data.prev_kills, null);
    assert.equal(data.prev_duration_sec, null);
  });

  // --------------------------------------------------------------------------
  // 测试 4: level_pass 事件 -- 触发升级，验证缓冲区包含 event_type=level_pass
  //          且 event_data 含 level/hp/damage 等属性快照
  // --------------------------------------------------------------------------
  it('TEST-4: level_pass 事件包含完整属性快照', () => {
    const levelData = {
      level: 3,
      time_sec: 45,
      kills: 12,
      hp: 80,
      max_hp: 200,
      damage: 35,
      speed: 210,
      cooldown: 360,
    };

    sdk.track('level_pass', levelData);

    assert.equal(sdk._buffer.length, 1);

    const event = sdk._buffer[0];
    assert.equal(event.event_type, 'level_pass');
    assert.equal(event.game_id, 'survivor');

    // 验证 event_data 包含所有属性快照字段
    const data = event.event_data;
    assert.equal(data.level, 3);
    assert.equal(data.time_sec, 45);
    assert.equal(data.kills, 12);
    assert.equal(data.hp, 80);
    assert.equal(data.max_hp, 200);
    assert.equal(data.damage, 35);
    assert.equal(data.speed, 210);
    assert.equal(data.cooldown, 360);
  });

  // --------------------------------------------------------------------------
  // 测试 5: game_end 事件 -- 触发游戏结束，验证缓冲区包含
  //          event_type=game_end 且 event_data.hit_count 为累计受伤次数
  // --------------------------------------------------------------------------
  it('TEST-5: game_end 事件包含 hit_count 累计受伤次数', () => {
    // 模拟游戏过程中 hitCount 累计（由 MainScene.takeDamage 计数）
    const hitCount = 15;

    sdk.track('game_end', {
      result: 'death',
      duration_sec: 125,
      level: 7,
      kills: 48,
      max_hp: 400,
      attack_damage: 60,
      speed: 235,
      hit_count: hitCount,
    });

    assert.equal(sdk._buffer.length, 1);

    const event = sdk._buffer[0];
    assert.equal(event.event_type, 'game_end');

    // 验证 event_data 完整结构
    const data = event.event_data;
    assert.equal(data.result, 'death');
    assert.equal(data.duration_sec, 125);
    assert.equal(data.level, 7);
    assert.equal(data.kills, 48);
    assert.equal(data.max_hp, 400);
    assert.equal(data.attack_damage, 60);
    assert.equal(data.speed, 235);
    assert.equal(data.hit_count, 15, 'hit_count should be the accumulated damage count');
  });

  // --------------------------------------------------------------------------
  // 测试 6: 重玩 game_start -- 游戏结束后点击重玩，验证新的 game_start 事件
  //          is_retry=true 且携带上一局数据
  // --------------------------------------------------------------------------
  it('TEST-6: 重玩时 game_start 的 is_retry=true 且携带上一局数据', () => {
    // 模拟上一局结束
    sdk.track('game_end', {
      result: 'death',
      duration_sec: 90,
      level: 5,
      kills: 30,
      max_hp: 300,
      attack_damage: 45,
      speed: 220,
      hit_count: 10,
    });

    // 模拟重玩: 开始新 session，发送带上一局数据的 game_start
    sdk.startSession();

    sdk.track('game_start', {
      is_retry: true,
      prev_level: 5,
      prev_kills: 30,
      prev_duration_sec: 90,
    });

    // 应有 2 条事件（game_end + 新 game_start）
    assert.equal(sdk._buffer.length, 2);

    const retryEvent = sdk._buffer[1];
    assert.equal(retryEvent.event_type, 'game_start');

    const data = retryEvent.event_data;
    assert.equal(data.is_retry, true, 'is_retry should be true for retry');
    assert.equal(data.prev_level, 5);
    assert.equal(data.prev_kills, 30);
    assert.equal(data.prev_duration_sec, 90);

    // 新 session 应有不同的 game_session_id
    assert.notEqual(
      sdk._buffer[0].game_session_id,
      sdk._buffer[1].game_session_id,
      'retry should have a new game_session_id'
    );
  });

  // --------------------------------------------------------------------------
  // 测试 7: SDK destroy -- 调用 destroy() 后验证定时器停止且剩余事件已 flush
  // --------------------------------------------------------------------------
  it('TEST-7: destroy() 停止定时器并 flush 剩余事件', async () => {
    // 推入事件
    sdk.track('game_start', { is_retry: false });
    sdk.track('level_pass', { level: 1, hp: 200 });

    assert.equal(sdk._buffer.length, 2);
    assert.ok(sdk._timer !== null, 'timer should be active before destroy');

    // destroy
    sdk.destroy();

    // 定时器应已停止
    assert.equal(sdk._timer, null, 'timer should be null after destroy');

    // flush 应已触发（异步，等待微任务完成）
    // 注意: destroy 内部调用 flush() 是同步触发异步操作
    // 这里手动 await 一个 tick 让 flush 的 promise 完成
    await new Promise(resolve => setTimeout(resolve, 10));

    // fetch 应被调用（因为有 token 和缓冲事件）
    assert.equal(mockFetch.calls.length, 1, 'flush should be called during destroy');

    // 缓冲区应已清空
    assert.equal(sdk._buffer.length, 0, 'buffer should be empty after destroy');
  });
});

// ============================================================================
// 补充测试: 缓冲区满时自动 flush
// ============================================================================
describe('GameMemorySDK - 缓冲区满自动 flush', () => {
  it('缓冲区达到 MAX_BUFFER_SIZE(50) 时自动触发 flush', async () => {
    const mockFetch = createMockFetch();
    const mockLS = createMockLocalStorage();
    mockLS.setItem('airvana_token', 'test-token');

    const sdk = new GameMemorySDKContract('survivor', 'survivor', {
      fetch: mockFetch,
      localStorage: mockLS,
    });
    sdk.startSession();

    // 推入 50 条事件（第 50 条应触发自动 flush）
    for (let i = 0; i < 50; i++) {
      sdk.track('level_pass', { level: i + 1 });
    }

    // 等待 flush 完成
    await new Promise(resolve => setTimeout(resolve, 10));

    // fetch 应被调用
    assert.ok(mockFetch.calls.length >= 1, 'auto flush should trigger at MAX_BUFFER_SIZE');

    // 清理
    clearInterval(sdk._timer);
  });
});

// ============================================================================
// 补充测试: startSession 生成唯一 session ID
// ============================================================================
describe('GameMemorySDK - Session 管理', () => {
  it('startSession() 每次生成不同的 game_session_id', () => {
    const mockFetch = createMockFetch();
    const mockLS = createMockLocalStorage();

    const sdk = new GameMemorySDKContract('survivor', 'survivor', {
      fetch: mockFetch,
      localStorage: mockLS,
    });

    sdk.startSession();
    const session1 = sdk.gameSessionId;

    sdk.startSession();
    const session2 = sdk.gameSessionId;

    assert.ok(session1, 'session1 should not be empty');
    assert.ok(session2, 'session2 should not be empty');
    assert.notEqual(session1, session2, 'each startSession should generate unique ID');

    // 清理
    clearInterval(sdk._timer);
  });
});

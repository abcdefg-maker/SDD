/**
 * ============================================================================
 * 文件：scenes/MainScene.js
 * 作用：主游戏场景 - 游戏的核心逻辑都在这里
 * ============================================================================
 *
 * 【这个文件的重要性】
 * 这是整个游戏最核心的文件，包含：
 * - 玩家控制
 * - 敌人生成和 AI
 * - 子弹发射
 * - 碰撞检测
 * - 经验和升级系统
 * - 游戏结束判定
 *
 * 【类比 Python】
 * 相当于游戏的主类：
 *   class MainScene:
 *       def __init__(self):      # 对应 create()
 *           self.player = ...
 *       def update(self, dt):    # 对应 update()
 *           self.handle_input()
 *           self.update_enemies()
 *
 * 【Phaser 场景生命周期】
 * 1. constructor() - 类实例化（不做太多事）
 * 2. preload()     - 加载资源（本游戏不用图片，所以省略）
 * 3. create()      - 初始化游戏对象（只执行一次）
 * 4. update()      - 游戏主循环（每帧执行，约 60 次/秒）
 */

// ============================================================================
// 导入
// ============================================================================

// 导入 Phaser 游戏引擎
import Phaser from 'phaser';

// 导入游戏数值配置
// as CONFIG 是给导入的 gameConfig 起别名，代码中更简洁
import { gameConfig as CONFIG } from '../config/gameConfig';

// 导入游戏记忆 SDK（用于上报玩家行为数据到 Avatar API）
import GameMemorySDK from '../../_shared/game-memory-sdk';


// ============================================================================
// 场景类定义
// ============================================================================

/**
 * MainScene - 主游戏场景
 *
 * 【extends 继承】
 * extends Phaser.Scene 表示 MainScene 继承自 Phaser.Scene
 * 这样我们就可以使用 Phaser 提供的所有场景功能：
 * - this.add: 添加游戏对象
 * - this.physics: 物理系统
 * - this.input: 输入系统
 * - this.time: 定时器
 * - this.scene: 场景管理
 * - this.events: 事件系统
 *
 * 【类比 Python】
 * class MainScene(Phaser.Scene):
 *     pass
 */
export class MainScene extends Phaser.Scene {

  // ==========================================================================
  // constructor - 构造函数
  // ==========================================================================
  /**
   * 构造函数：创建场景实例时调用
   *
   * 【super() 调用父类构造函数】
   * 必须调用 super()，并传入场景配置对象
   * { key: 'MainScene' } 是场景的唯一标识符，用于：
   * - 在其他场景中引用：this.scene.start('MainScene')
   * - 在配置中注册场景
   *
   * 【类比 Python】
   * def __init__(self):
   *     super().__init__({'key': 'MainScene'})
   */
  constructor() {
    super({ key: 'MainScene' });
  }

  // ==========================================================================
  // create - 场景初始化（只执行一次）
  // ==========================================================================
  /**
   * create 方法：场景启动时自动调用
   *
   * 【执行时机】
   * - 场景首次启动时
   * - 场景重启时（this.scene.restart()）
   *
   * 【应该在这里做什么】
   * - 创建游戏对象（玩家、敌人、UI）
   * - 初始化状态变量
   * - 绑定输入事件
   * - 启动其他场景
   *
   * 【不应该在这里做什么】
   * - 游戏逻辑（放 update 里）
   * - 每帧需要执行的代码（放 update 里）
   */
  create() {

    // ------------------------------------------------------------------------
    // 1. 初始化游戏状态变量
    // ------------------------------------------------------------------------
    /**
     * 这些变量存储游戏的当前状态
     * 使用 this.xxx 把它们挂在场景实例上，这样在其他方法中也能访问
     */

    this.level = 1;              // 当前等级
    this.exp = 0;                // 当前经验值
    this.gameTime = 0;           // 游戏时间（毫秒）
    this.isGameOver = false;     // 游戏是否结束
    this.killCount = 0;          // 击杀数量
    this.lastAttackTime = 0;     // 上次攻击时间（用于冷却判断）
    this.lastSpawnTime = 0;      // 上次生成敌人时间
    this.isInvincible = false;   // 玩家是否无敌状态
    this.hitCount = 0;           // 本局累计受伤次数（用于 game_end 上报）

    // ------------------------------------------------------------------------
    // 2. 从配置文件加载数值
    // ------------------------------------------------------------------------
    /**
     * 把配置文件中的数值复制到实例变量
     * 这样做是因为这些值在游戏中可能会改变（如升级后速度增加）
     */
    this.initFromConfig();

    // ------------------------------------------------------------------------
    // 3. 创建玩家
    // ------------------------------------------------------------------------
    /**
     * this.add.circle(x, y, radius, color) 创建一个圆形
     *
     * 参数说明：
     * - 400, 300: 圆心坐标（画布中心）
     * - CONFIG.player.size: 半径（15 像素）
     * - parseInt(CONFIG.player.color): 颜色（需要转成数字）
     *
     * 【为什么用 parseInt】
     * 配置中颜色是字符串 '0x4488ff'
     * Phaser 需要数字 4491519
     * parseInt('0x4488ff') 可以正确转换
     */
    this.player = this.add.circle(
      400,                              // x 坐标（画布中心）
      300,                              // y 坐标（画布中心）
      CONFIG.player.size,               // 半径
      parseInt(CONFIG.player.color)     // 颜色
    );

    /**
     * this.physics.add.existing(gameObject) 给对象启用物理
     *
     * 启用后，对象会获得 body 属性，可以：
     * - 设置速度：body.setVelocity(x, y)
     * - 设置碰撞：body.setCollideWorldBounds(true)
     * - 检测碰撞
     *
     * 【重要】不启用物理的对象无法移动！
     */
    this.physics.add.existing(this.player);

    /**
     * setCollideWorldBounds(true) 不让玩家出画布边界
     *
     * 如果不设置，玩家可以移动到画布外面
     */
    this.player.body.setCollideWorldBounds(true);

    // ------------------------------------------------------------------------
    // 4. 创建对象分组（Group）
    // ------------------------------------------------------------------------
    /**
     * 【什么是 Group】
     * Group 是管理同类对象的容器，好处是：
     * - 可以遍历所有成员：group.getChildren().forEach(...)
     * - 可以批量操作
     * - 统一管理生命周期
     *
     * 【类比 Python】
     * self.enemies = []  # 敌人列表
     * self.bullets = []  # 子弹列表
     */
    this.enemies = this.add.group();    // 敌人分组
    this.bullets = this.add.group();    // 子弹分组
    this.expOrbs = this.add.group();    // 经验球分组

    // ------------------------------------------------------------------------
    // 5. 初始化键盘控制
    // ------------------------------------------------------------------------
    /**
     * createCursorKeys() 创建方向键监听
     *
     * 返回一个对象，包含：
     * - this.cursors.up
     * - this.cursors.down
     * - this.cursors.left
     * - this.cursors.right
     * - this.cursors.space
     * - this.cursors.shift
     *
     * 使用时：this.cursors.left.isDown 判断左键是否按下
     */
    this.cursors = this.input.keyboard.createCursorKeys();

    /**
     * addKey() 添加自定义按键监听
     *
     * 让玩家可以用 WASD 控制（除了方向键）
     * Phaser.Input.Keyboard.KeyCodes.W 是 W 键的键码
     */
    this.wasd = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // ------------------------------------------------------------------------
    // 6. 启动 UI 场景
    // ------------------------------------------------------------------------
    /**
     * this.scene.launch('UIScene') 启动另一个场景并行运行
     *
     * 【launch vs start】
     * - launch: 启动新场景，当前场景继续运行（并行）
     * - start: 停止当前场景，切换到新场景
     *
     * 这里用 launch，让 MainScene 和 UIScene 同时运行
     */
    this.scene.launch('UIScene');

    // ------------------------------------------------------------------------
    // 7. 生成初始敌人
    // ------------------------------------------------------------------------
    /**
     * 游戏开始时就生成一些敌人
     * 数量由配置决定：CONFIG.game.initialEnemyCount
     */
    for (let i = 0; i < CONFIG.game.initialEnemyCount; i++) {
      this.spawnEnemy();
    }

    // ------------------------------------------------------------------------
    // 8. 调试模式 - FPS 和对象数量显示
    // ------------------------------------------------------------------------
    if (CONFIG.game.debug) {
      this.debugText = this.add.text(10, 10, '', {
        fontSize: '12px',
        color: '#00ff00',
        backgroundColor: '#00000080',
        padding: { x: 5, y: 5 }
      });
      this.debugText.setDepth(1000);  // 显示在最上层
    }

    // ------------------------------------------------------------------------
    // 9. 初始化游戏记忆 SDK（采集玩家行为数据）
    // ------------------------------------------------------------------------
    this._initGameMemory();
  }

  // ==========================================================================
  // initFromConfig - 从配置初始化数值
  // ==========================================================================
  /**
   * 把配置中的数值复制到实例变量
   *
   * 【为什么要复制而不是直接用 CONFIG】
   * 因为这些值在游戏中会改变（如升级后攻击力增加）
   * 复制到实例变量后可以安全地修改
   */
  initFromConfig() {
    this.playerSpeed = CONFIG.player.speed;       // 玩家速度
    this.playerHP = CONFIG.player.hp;             // 当前血量
    this.maxHP = CONFIG.player.hp;                // 最大血量
    this.attackDamage = CONFIG.attack.damage;     // 攻击伤害
    this.attackRange = CONFIG.attack.range;       // 攻击范围
    this.attackCooldown = CONFIG.attack.cooldown; // 攻击冷却
    this.spawnCooldown = CONFIG.enemy.spawnCooldown; // 敌人生成间隔
    this.expToNext = CONFIG.exp.baseToLevelUp;    // 升级所需经验
  }

  // ==========================================================================
  // _initGameMemory - 初始化游戏记忆 SDK
  // ==========================================================================
  /**
   * 创建 GameMemorySDK 实例，注册到 game.registry，
   * 启动新 session 并发送 game_start 事件。
   * 全部用 try/catch 包裹，防止 SDK 异常影响游戏。
   */
  _initGameMemory() {
    try {
      this._gameMemorySDK = new GameMemorySDK('survivor', 'survivor');
      this.game.registry.set('gameMemory', this._gameMemorySDK);
      this._gameMemorySDK.startSession();
      this._trackGameStart(false);
    } catch (e) {
      // SDK 初始化失败不影响游戏
    }
  }

  // ==========================================================================
  // _trackGameStart - 发送 game_start 事件
  // ==========================================================================
  /**
   * 发送 game_start 事件，支持首次开始和重玩两种场景。
   *
   * @param {boolean} isRetry - 是否为重玩
   */
  _trackGameStart(isRetry) {
    try {
      if (!this._gameMemorySDK) return;

      const lastData = this._gameMemorySDK._lastGameData;
      this._gameMemorySDK.track('game_start', {
        is_retry: isRetry,
        prev_level: isRetry && lastData ? lastData.level : null,
        prev_kills: isRetry && lastData ? lastData.kills : null,
        prev_duration_sec: isRetry && lastData ? lastData.duration_sec : null,
      });
    } catch (e) {
      // 上报失败不影响游戏
    }
  }

  // ==========================================================================
  // _trackLevelPass - 发送 level_pass 事件
  // ==========================================================================
  /**
   * 升级时发送完整属性快照。
   */
  _trackLevelPass() {
    try {
      if (!this._gameMemorySDK) return;

      this._gameMemorySDK.track('level_pass', {
        level: this.level,
        time_sec: Math.floor(this.gameTime / 1000),
        kills: this.killCount,
        hp: this.playerHP,
        max_hp: this.maxHP,
        damage: this.attackDamage,
        speed: this.playerSpeed,
        cooldown: this.attackCooldown,
      });
    } catch (e) {
      // 上报失败不影响游戏
    }
  }

  // ==========================================================================
  // _trackGameEnd - 发送 game_end 事件
  // ==========================================================================
  /**
   * 游戏结束时发送统计数据（含 hitCount 聚合）。
   */
  _trackGameEnd() {
    try {
      if (!this._gameMemorySDK) return;

      const durationSec = Math.floor(this.gameTime / 1000);

      // 保存本局数据，供重玩时使用
      this._gameMemorySDK._lastGameData = {
        level: this.level,
        kills: this.killCount,
        duration_sec: durationSec,
      };

      this._gameMemorySDK.track('game_end', {
        result: 'death',
        duration_sec: durationSec,
        level: this.level,
        kills: this.killCount,
        max_hp: this.maxHP,
        attack_damage: this.attackDamage,
        speed: this.playerSpeed,
        hit_count: this.hitCount,
      });
    } catch (e) {
      // 上报失败不影响游戏
    }
  }

  // ==========================================================================
  // update - 游戏主循环（每帧执行）
  // ==========================================================================
  /**
   * update 方法：每帧自动调用
   *
   * 【执行频率】
   * 默认 60fps，即每秒执行 60 次，约 16.67ms 一次
   *
   * 【参数说明】
   * @param {number} time  - 游戏启动至今的总毫秒数
   * @param {number} delta - 上一帧到这一帧的毫秒数（约 16.67ms）
   *
   * 【time 的用途】
   * 判断冷却：if (time - lastAttackTime >= cooldown)
   *
   * 【delta 的用途】
   * 帧无关的移动：position += speed * delta / 1000
   * 这样即使帧率波动，移动速度也是恒定的
   *
   * 【应该在这里做什么】
   * - 处理输入
   * - 更新对象位置
   * - 检测碰撞
   * - 游戏逻辑判断
   */
  update(time, delta) {
    // 游戏结束后不再更新
    if (this.isGameOver) return;

    // 累计游戏时间
    this.gameTime += delta;

    // 每帧执行的操作（顺序很重要）
    this.handlePlayerMovement();    // 1. 处理玩家移动
    this.handleAutoAttack(time);    // 2. 自动攻击（需要 time 判断冷却）
    this.handleEnemySpawn(time);    // 3. 生成新敌人
    this.updateEnemies();           // 4. 更新敌人（追踪玩家）
    this.checkCollisions();         // 5. 碰撞检测
    this.updateUI();                // 6. 更新 UI 显示
    this.updateDebug();             // 7. 更新调试信息（仅调试模式）
  }

  // ==========================================================================
  // updateDebug - 更新调试信息
  // ==========================================================================
  /**
   * 调试模式下显示性能和游戏状态信息
   * 帮助开发时排查问题
   */
  updateDebug() {
    if (!CONFIG.game.debug || !this.debugText) return;

    this.debugText.setText([
      `FPS: ${Math.round(this.game.loop.actualFps)}`,
      `敌人: ${this.enemies.getChildren().length}/${CONFIG.game.maxEnemies}`,
      `子弹: ${this.bullets.getChildren().length}`,
      `经验球: ${this.expOrbs.getChildren().length}/${CONFIG.game.maxExpOrbs}`,
      `玩家: (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`,
      `无敌: ${this.isInvincible ? '是' : '否'}`
    ].join('\n'));
  }

  // ==========================================================================
  // handlePlayerMovement - 处理玩家移动
  // ==========================================================================
  /**
   * 根据键盘输入设置玩家速度
   *
   * 【移动原理】
   * 不直接改位置，而是设置速度（velocity）
   * 物理引擎会根据速度自动更新位置
   *
   * 【为什么用速度而不是直接改位置】
   * 1. 物理引擎会处理碰撞（如边界碰撞）
   * 2. 移动更平滑
   * 3. 可以和其他物理效果叠加
   */
  handlePlayerMovement() {
    // 获取玩家的物理体
    const body = this.player.body;

    // 先停止移动（速度归零）
    body.setVelocity(0);

    // 方向变量（-1, 0, 1）
    let vx = 0;  // 水平方向
    let vy = 0;  // 垂直方向

    // 检测按键，设置方向
    // isDown 属性表示按键是否正在按下
    if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;  // 左
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;  // 右
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;    // 上（y轴向下为正）
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;   // 下

    /**
     * 斜向移动速度修正
     *
     * 【问题】同时按两个方向键时，速度会变成 √2 倍
     * 比如：向右 200 + 向下 200 = 斜向 282.8
     *
     * 【解决】乘以 0.707（约等于 1/√2）
     * 这样斜向速度 = 200 × 0.707 × √2 ≈ 200
     */
    if (vx !== 0 && vy !== 0) {
      vx *= 0.707;
      vy *= 0.707;
    }

    // 设置速度（方向 × 速度值）
    body.setVelocity(vx * this.playerSpeed, vy * this.playerSpeed);
  }

  // ==========================================================================
  // handleAutoAttack - 自动攻击最近的敌人
  // ==========================================================================
  /**
   * 自动攻击逻辑：
   * 1. 检查攻击冷却
   * 2. 找到攻击范围内最近的敌人
   * 3. 向敌人发射子弹
   *
   * @param {number} time - 当前游戏时间（毫秒）
   */
  handleAutoAttack(time) {
    // 冷却检测：当前时间 - 上次攻击时间 < 冷却时间，则不能攻击
    if (time - this.lastAttackTime < this.attackCooldown) return;

    // 寻找最近的敌人
    let nearestEnemy = null;
    let nearestDist = this.attackRange;  // 初始值为攻击范围，只找范围内的

    // 遍历所有敌人
    this.enemies.getChildren().forEach((enemy) => {
      /**
       * Phaser.Math.Distance.Between(x1, y1, x2, y2)
       * 计算两点之间的距离（勾股定理）
       */
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        enemy.x, enemy.y
      );

      // 如果这个敌人更近，更新最近敌人
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestEnemy = enemy;
      }
    });

    // 如果找到敌人，发射子弹
    if (nearestEnemy) {
      this.shootBullet(nearestEnemy);
      this.lastAttackTime = time;  // 记录攻击时间
    }
  }

  // ==========================================================================
  // shootBullet - 发射子弹
  // ==========================================================================
  /**
   * 向目标发射一颗子弹
   *
   * @param {Object} target - 目标对象（敌人）
   */
  shootBullet(target) {
    // 创建子弹（小圆形）
    const bullet = this.add.circle(
      this.player.x,                      // 从玩家位置发射
      this.player.y,
      CONFIG.attack.bulletSize,           // 子弹大小
      parseInt(CONFIG.attack.bulletColor) // 子弹颜色
    );

    // 启用物理（让子弹可以移动）
    this.physics.add.existing(bullet);

    // 加入子弹分组（方便统一管理）
    this.bullets.add(bullet);

    // 存储子弹伤害（用于碰撞时计算）
    bullet.damage = this.attackDamage;

    /**
     * 计算子弹飞行方向
     *
     * Phaser.Math.Angle.Between(x1, y1, x2, y2)
     * 返回从点1到点2的角度（弧度）
     *
     * 弧度范围：-π 到 π
     * 0 = 向右，π/2 = 向下，π = 向左，-π/2 = 向上
     */
    const angle = Phaser.Math.Angle.Between(
      this.player.x, this.player.y,
      target.x, target.y
    );

    /**
     * 根据角度设置速度
     *
     * 【三角函数】
     * cos(angle) = x 方向分量（-1 到 1）
     * sin(angle) = y 方向分量（-1 到 1）
     *
     * 速度 = 方向 × 速度值
     * vx = cos(angle) × bulletSpeed
     * vy = sin(angle) × bulletSpeed
     */
    bullet.body.setVelocity(
      Math.cos(angle) * CONFIG.attack.bulletSpeed,
      Math.sin(angle) * CONFIG.attack.bulletSpeed
    );

    /**
     * 1 秒后自动销毁子弹
     *
     * this.time.delayedCall(delay, callback)
     * 延迟执行函数（类似 setTimeout）
     *
     * 【为什么要销毁】
     * 子弹飞出屏幕后如果不销毁，会越来越多，导致：
     * 1. 内存泄漏
     * 2. 碰撞检测变慢
     */
    this.time.delayedCall(1000, () => {
      // active 检查对象是否还存在（可能已被碰撞销毁）
      if (bullet.active) bullet.destroy();
    });
  }

  // ==========================================================================
  // handleEnemySpawn - 处理敌人生成
  // ==========================================================================
  /**
   * 按时间间隔生成新敌人
   * 游戏越久，生成间隔越短，每波数量越多
   *
   * @param {number} time - 当前游戏时间
   */
  handleEnemySpawn(time) {
    // 性能优化：达到最大数量则不再生成
    if (this.enemies.getChildren().length >= CONFIG.game.maxEnemies) return;

    /**
     * 计算当前生成间隔
     *
     * 公式：当前间隔 = 初始间隔 - 游戏时间 / 加速因子
     * 最小值：minSpawnCooldown
     *
     * Math.max(a, b) 取较大值，防止间隔变成负数
     */
    const adjustedCooldown = Math.max(
      CONFIG.enemy.minSpawnCooldown,
      this.spawnCooldown - this.gameTime / CONFIG.enemy.spawnAcceleration
    );

    // 冷却检测
    if (time - this.lastSpawnTime < adjustedCooldown) return;

    /**
     * 计算生成数量
     *
     * 每 30 秒增加 1 个
     * 1 + Math.floor(gameTime / 30000)
     * 0-30秒: 1个
     * 30-60秒: 2个
     * 60-90秒: 3个
     */
    const spawnCount = 1 + Math.floor(this.gameTime / 30000);

    // 性能优化：不超过最大数量
    const currentCount = this.enemies.getChildren().length;
    const actualSpawn = Math.min(spawnCount, CONFIG.game.maxEnemies - currentCount);

    for (let i = 0; i < actualSpawn; i++) {
      this.spawnEnemy();
    }

    this.lastSpawnTime = time;
  }

  // ==========================================================================
  // spawnEnemy - 生成一个敌人
  // ==========================================================================
  /**
   * 从屏幕边缘随机位置生成敌人
   */
  spawnEnemy() {
    // 随机选择边（0=上, 1=右, 2=下, 3=左）
    const side = Phaser.Math.Between(0, 3);

    let x, y;
    const W = CONFIG.game.width;   // 画布宽度
    const H = CONFIG.game.height;  // 画布高度

    /**
     * 根据边计算生成位置
     *
     * 生成在屏幕外 20 像素处，这样敌人会从屏幕外"走"进来
     */
    switch (side) {
      case 0:  // 上边
        x = Phaser.Math.Between(0, W);
        y = -20;  // 屏幕上方
        break;
      case 1:  // 右边
        x = W + 20;  // 屏幕右方
        y = Phaser.Math.Between(0, H);
        break;
      case 2:  // 下边
        x = Phaser.Math.Between(0, W);
        y = H + 20;  // 屏幕下方
        break;
      default:  // 左边
        x = -20;  // 屏幕左方
        y = Phaser.Math.Between(0, H);
    }

    // 创建敌人（红色圆形）
    const enemy = this.add.circle(
      x, y,
      CONFIG.enemy.size,
      parseInt(CONFIG.enemy.color)
    );

    // 启用物理
    this.physics.add.existing(enemy);

    // 加入敌人分组
    this.enemies.add(enemy);

    /**
     * 设置敌人属性
     *
     * 血量随游戏时间增加：基础血量 + 游戏分钟数 × 增长值
     */
    const minutesPassed = this.gameTime / 60000;  // 游戏已过分钟数
    const hpBonus = Math.floor(minutesPassed * CONFIG.enemy.hpGrowthPerMinute);

    enemy.hp = CONFIG.enemy.baseHP + hpBonus;     // 当前血量
    enemy.maxHp = CONFIG.enemy.baseHP + hpBonus;  // 最大血量

    // 速度随机浮动
    enemy.speed = CONFIG.enemy.baseSpeed + Math.random() * CONFIG.enemy.speedVariation;

    enemy.damage = CONFIG.enemy.damage;  // 碰撞伤害
  }

  // ==========================================================================
  // updateEnemies - 更新敌人（追踪玩家）
  // ==========================================================================
  /**
   * 让所有敌人向玩家移动
   */
  updateEnemies() {
    this.enemies.getChildren().forEach((enemy) => {
      const body = enemy.body;

      // 计算朝向玩家的角度
      const angle = Phaser.Math.Angle.Between(
        enemy.x, enemy.y,
        this.player.x, this.player.y
      );

      // 获取敌人速度（如果没设置，用默认值）
      const speed = enemy.speed || CONFIG.enemy.baseSpeed;

      // 根据角度设置速度
      body.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
    });
  }

  // ==========================================================================
  // checkCollisions - 碰撞检测
  // ==========================================================================
  /**
   * 检测三种碰撞：
   * 1. 子弹 vs 敌人
   * 2. 敌人 vs 玩家
   * 3. 玩家 vs 经验球
   *
   * 【为什么手动检测而不用 Phaser 的碰撞系统】
   * Phaser 的 arcade.collider/overlap 需要设置碰撞体大小
   * 对于圆形，手动计算距离更准确
   */
  checkCollisions() {
    /**
     * 【优化策略】
     * 1. 先收集需要销毁的对象，遍历完再统一销毁
     * 2. 添加提前退出检查，跳过无效对象
     * 3. 简单距离预检，减少精确计算
     */

    // 收集需要销毁的对象
    const bulletsToDestroy = [];
    const enemiesToKill = [];
    const orbsToPickup = [];

    // ----------------------------------------------------------------------
    // 子弹击中敌人
    // ----------------------------------------------------------------------
    this.bullets.getChildren().forEach((bullet) => {
      // 跳过已标记销毁的子弹
      if (!bullet.active) return;

      this.enemies.getChildren().forEach((enemy) => {
        // 跳过已标记销毁的敌人
        if (!enemy.active || enemy.hp <= 0) return;

        // 性能优化：先做简单距离检查（避免 sqrt 计算）
        const dx = Math.abs(bullet.x - enemy.x);
        const dy = Math.abs(bullet.y - enemy.y);
        const checkDist = CONFIG.enemy.size + CONFIG.attack.bulletSize;
        if (dx > checkDist || dy > checkDist) return;

        // 精确距离检测
        const dist = Phaser.Math.Distance.Between(
          bullet.x, bullet.y,
          enemy.x, enemy.y
        );

        if (dist < checkDist) {
          // 敌人扣血
          enemy.hp -= bullet.damage || this.attackDamage;

          // 标记子弹销毁
          bulletsToDestroy.push(bullet);

          // 如果敌人死亡，加入待处理列表
          if (enemy.hp <= 0) {
            enemiesToKill.push(enemy);
          }
        }
      });
    });

    // ----------------------------------------------------------------------
    // 敌人碰到玩家
    // ----------------------------------------------------------------------
    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active) return;

      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        enemy.x, enemy.y
      );

      if (dist < CONFIG.player.size + CONFIG.enemy.size) {
        // 玩家受伤（内部有无敌判断）
        this.takeDamage(enemy.damage || CONFIG.enemy.damage);
      }
    });

    // ----------------------------------------------------------------------
    // 玩家拾取经验球
    // ----------------------------------------------------------------------
    this.expOrbs.getChildren().forEach((orb) => {
      if (!orb.active) return;

      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        orb.x, orb.y
      );

      if (dist < CONFIG.exp.pickupRange) {
        orbsToPickup.push(orb);
      }
    });

    // ----------------------------------------------------------------------
    // 统一处理销毁（避免遍历中销毁导致的问题）
    // ----------------------------------------------------------------------
    bulletsToDestroy.forEach(bullet => {
      if (bullet.active) bullet.destroy();
    });

    enemiesToKill.forEach(enemy => {
      if (enemy.active) this.onEnemyKilled(enemy);
    });

    orbsToPickup.forEach(orb => {
      if (orb.active) {
        this.gainExp(orb.value || CONFIG.exp.baseValue);
        orb.destroy();
      }
    });
  }

  // ==========================================================================
  // onEnemyKilled - 敌人被击杀
  // ==========================================================================
  /**
   * 敌人死亡时调用
   * 1. 生成经验球
   * 2. 增加击杀计数
   * 3. 销毁敌人
   *
   * @param {Object} enemy - 被击杀的敌人
   */
  onEnemyKilled(enemy) {
    // 闪白效果：敌人死亡前变白
    enemy.setFillStyle(0xffffff);

    // 延迟 50ms 执行死亡逻辑，让闪白效果可见
    this.time.delayedCall(50, () => {
      // 检查敌人是否还存在
      if (!enemy.active) return;

      // 性能优化：经验球数量限制
      if (this.expOrbs.getChildren().length < CONFIG.game.maxExpOrbs) {
        // 在敌人位置生成经验球
        const orb = this.add.circle(
          enemy.x,
          enemy.y,
          CONFIG.exp.orbSize,
          parseInt(CONFIG.exp.orbColor)
        );
        this.physics.add.existing(orb);
        this.expOrbs.add(orb);

        // 经验值随等级略有增加
        orb.value = CONFIG.exp.baseValue + Math.floor(this.level / 3);
      }

      // 更新击杀计数
      this.killCount++;

      // 销毁敌人
      enemy.destroy();
    });
  }

  // ==========================================================================
  // takeDamage - 玩家受伤
  // ==========================================================================
  /**
   * 玩家受到伤害
   *
   * @param {number} damage - 伤害值
   */
  takeDamage(damage) {
    // 无敌状态不受伤
    if (this.isInvincible) return;

    // 扣血
    this.playerHP -= damage;

    // 累计受伤次数（用于 game_end 上报 hit_count）
    this.hitCount++;

    // 进入无敌状态
    this.isInvincible = true;

    /**
     * 受伤反馈：闪烁效果（替代原来的变红）
     *
     * tweens.add 创建补间动画
     * yoyo: true 表示往返动画
     * repeat: 次数
     */
    this.tweens.add({
      targets: this.player,
      alpha: 0.3,           // 变半透明
      duration: 100,        // 100ms
      yoyo: true,           // 往返
      repeat: CONFIG.invincible.flashCount - 1,  // 闪烁次数
      onComplete: () => {
        // 闪烁结束后确保恢复不透明
        if (this.player.active) {
          this.player.setAlpha(1);
        }
      }
    });

    // 无敌时间结束
    this.time.delayedCall(CONFIG.invincible.duration, () => {
      this.isInvincible = false;
      // 确保玩家恢复正常显示
      if (this.player.active) {
        this.player.setAlpha(1);
        this.player.setFillStyle(parseInt(CONFIG.player.color));
      }
    });

    // 检查是否死亡
    if (this.playerHP <= 0) {
      this.gameOver();
    }
  }

  // ==========================================================================
  // gainExp - 获得经验
  // ==========================================================================
  /**
   * 获得经验值，检查是否升级
   *
   * @param {number} amount - 经验值
   */
  gainExp(amount) {
    this.exp += amount;

    /**
     * 循环检查升级
     *
     * 用 while 而不是 if，因为一次可能升多级
     * 比如：当前经验 5，获得 30 经验，可能连升 3 级
     */
    while (this.exp >= this.expToNext) {
      this.exp -= this.expToNext;  // 扣除升级所需经验
      this.levelUp();
    }
  }

  // ==========================================================================
  // levelUp - 升级
  // ==========================================================================
  /**
   * 处理升级
   * 1. 增加等级
   * 2. 提高属性
   * 3. 回复生命
   * 4. 播放特效
   */
  levelUp() {
    this.level++;

    // 下一级所需经验增加
    this.expToNext = Math.floor(this.expToNext * CONFIG.exp.levelUpMultiplier);

    // 升级奖励（从配置读取）
    this.attackDamage += CONFIG.levelUp.damageBonus;         // 增加攻击力

    // 减少攻击冷却（有最小值限制）
    this.attackCooldown = Math.max(
      CONFIG.levelUp.minCooldown,
      this.attackCooldown - CONFIG.levelUp.cooldownReduction
    );

    this.maxHP += CONFIG.levelUp.maxHPBonus;                 // 增加最大血量

    // 回复血量（不超过最大值）
    this.playerHP = Math.min(
      this.playerHP + CONFIG.levelUp.healAmount,
      this.maxHP
    );

    this.playerSpeed += CONFIG.levelUp.speedBonus;           // 增加移动速度

    /**
     * 升级特效：短暂放大
     *
     * setScale(scale) 设置缩放
     * 1 = 原始大小
     * 1.5 = 放大 1.5 倍
     */
    this.player.setScale(1.5);

    // 200ms 后恢复原大小
    this.time.delayedCall(200, () => {
      if (this.player.active) {
        this.player.setScale(1);
      }
    });

    // 上报 level_pass 事件（升级时的属性快照）
    this._trackLevelPass();
  }

  // ==========================================================================
  // updateUI - 更新 UI 场景
  // ==========================================================================
  /**
   * 向 UI 场景发送数据
   *
   * 【事件通信】
   * this.events.emit(eventName, data) 发送事件
   * 其他场景可以监听这个事件并接收数据
   */
  updateUI() {
    this.events.emit('updateUI', {
      hp: this.playerHP,
      maxHP: this.maxHP,
      level: this.level,
      exp: this.exp,
      expToNext: this.expToNext,
      time: Math.floor(this.gameTime / 1000),  // 转换为秒
      kills: this.killCount
    });
  }

  // ==========================================================================
  // gameOver - 游戏结束
  // ==========================================================================
  /**
   * 游戏结束处理
   */
  gameOver() {
    // 标记游戏结束（update 会检查这个标志）
    this.isGameOver = true;

    // 上报 game_end 事件
    this._trackGameEnd();

    // 暂停物理引擎（所有物体停止移动）
    this.physics.pause();

    /**
     * 显示 GAME OVER 文字
     *
     * this.add.text(x, y, text, style)
     * - x, y: 位置
     * - text: 文字内容
     * - style: 样式对象
     */
    const text = this.add.text(400, 280, 'GAME OVER', {
      fontSize: '48px',
      color: '#ff0000',
      fontStyle: 'bold'
    });

    /**
     * setOrigin(x, y) 设置原点
     *
     * 默认原点在左上角 (0, 0)
     * setOrigin(0.5) 设为中心，这样文字会居中显示
     */
    text.setOrigin(0.5);

    // 显示统计信息
    const statsText = this.add.text(400, 340,
      `存活时间: ${Math.floor(this.gameTime / 1000)}秒\n等级: ${this.level}\n击杀: ${this.killCount}`, {
      fontSize: '20px',
      color: '#ffffff',
      align: 'center'
    });
    statsText.setOrigin(0.5);

    // 显示重新开始提示
    const restartText = this.add.text(400, 420, '点击重新开始', {
      fontSize: '20px',
      color: '#ffff00'
    });
    restartText.setOrigin(0.5);

    /**
     * 点击重新开始
     *
     * this.input.once(event, callback)
     * - once: 只监听一次，触发后自动移除
     * - 'pointerdown': 鼠标点击或触摸
     */
    this.input.once('pointerdown', () => {
      // 重玩前：开始新 session 并发送 game_start(is_retry=true)
      try {
        if (this._gameMemorySDK) {
          this._gameMemorySDK.startSession();
          this._trackGameStart(true);
        }
      } catch (e) {
        // 上报失败不影响重玩
      }

      // 重启主场景
      this.scene.restart();

      // 重启 UI 场景
      this.scene.get('UIScene').scene.restart();
    });
  }
}

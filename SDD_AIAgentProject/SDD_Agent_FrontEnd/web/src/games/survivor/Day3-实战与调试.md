# Day 3：实战与调试

> 本文档是游戏开发 3 天速成方案的第三天内容，重点讲解调试技巧和实战演练。
>
> 学习目标：能独立排查问题，能写出让 AI 理解的需求，完成实战任务

---

## 目录

1. [调试技巧](#1-调试技巧)
2. [常见问题排查](#2-常见问题排查)
3. [性能优化](#3-性能优化)
4. [与 AI 协作开发](#4-与-ai-协作开发)
5. [实战练习（带答案）](#5-实战练习带答案)
6. [进阶练习](#6-进阶练习)
7. [下一步学习建议](#7-下一步学习建议)

---

## 1. 调试技巧

### 1.1 Phaser 物理调试模式

```javascript
// config/index.js
export const gameConfig = {
  // ...
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: true  // 开启调试模式
    }
  }
};

// 调试模式显示的内容：
// - 蓝色边框：物理碰撞体的边界
// - 绿色箭头：速度方向和大小
// - 红色框：静态物体
```

#### 调试模式的作用

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│    ┌───────────────┐                                        │
│    │   ┌─────┐     │  ← 蓝色边框：碰撞体大小                 │
│    │   │玩家 │ ──▶ │  ← 绿色箭头：移动方向                   │
│    │   └─────┘     │                                        │
│    └───────────────┘                                        │
│                                                              │
│    用途：                                                    │
│    1. 检查碰撞体大小是否正确                                  │
│    2. 确认对象是否有速度                                      │
│    3. 排查"碰撞不触发"的问题                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 控制台日志技巧

#### 基础用法

```javascript
// 普通日志
console.log('玩家位置:', this.player.x, this.player.y);

// 对象结构
console.log('敌人对象:', enemy);
console.log('敌人属性:', {
  hp: enemy.hp,
  x: enemy.x,
  y: enemy.y,
  speed: enemy.speed
});

// 警告和错误
console.warn('血量过低:', this.playerHP);
console.error('找不到目标');

// 分组日志
console.group('敌人状态');
this.enemies.getChildren().forEach((enemy, i) => {
  console.log(`敌人${i}:`, enemy.hp, enemy.x, enemy.y);
});
console.groupEnd();

// 表格形式
console.table(this.enemies.getChildren().map(e => ({
  hp: e.hp,
  x: Math.round(e.x),
  y: Math.round(e.y)
})));
```

#### 避免 update 刷屏

```javascript
// 问题：update 每秒执行 60 次，console.log 会刷屏

// 解决方案 1：每秒打印一次
update(time, delta) {
  if (Math.floor(time / 1000) !== this.lastLogSecond) {
    this.lastLogSecond = Math.floor(time / 1000);
    console.log('状态:', {
      hp: this.playerHP,
      enemies: this.enemies.getChildren().length
    });
  }
}

// 解决方案 2：只在条件满足时打印
update() {
  if (this.playerHP < 30 && !this.lowHPWarned) {
    console.warn('血量过低:', this.playerHP);
    this.lowHPWarned = true;
  }
}

// 解决方案 3：使用帧计数器
create() {
  this.frameCount = 0;
}

update() {
  this.frameCount++;
  if (this.frameCount % 60 === 0) {  // 每 60 帧（约 1 秒）
    console.log('FPS:', Math.round(this.game.loop.actualFps));
  }
}
```

#### 调试特定函数

```javascript
// 追踪函数调用
shootBullet(target) {
  console.log('shootBullet 被调用', {
    playerPos: { x: this.player.x, y: this.player.y },
    targetPos: { x: target.x, y: target.y }
  });

  // ... 原有代码
}

// 打印调用栈（找到是谁调用了这个函数）
takeDamage(damage) {
  console.trace('takeDamage 调用栈');
  // ... 原有代码
}
```

### 1.3 游戏内调试 UI

```javascript
create() {
  // 创建调试文字
  this.debugText = this.add.text(10, 10, '', {
    fontSize: '12px',
    color: '#00ff00',
    backgroundColor: '#00000080',
    padding: { x: 5, y: 5 }
  });
  this.debugText.setDepth(1000);  // 确保显示在最上层
}

update() {
  // 更新调试信息
  this.debugText.setText([
    `FPS: ${Math.round(this.game.loop.actualFps)}`,
    `玩家: (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`,
    `血量: ${this.playerHP}/${this.maxHP}`,
    `敌人数: ${this.enemies.getChildren().length}`,
    `子弹数: ${this.bullets.getChildren().length}`,
    `游戏时间: ${Math.floor(this.gameTime / 1000)}s`
  ].join('\n'));
}
```

### 1.4 浏览器开发者工具

```
按 F12 打开开发者工具

┌─────────────────────────────────────────────────────────────┐
│  Elements（元素）                                            │
│  - 查看 DOM 结构                                             │
│  - 检查 Canvas 元素是否存在                                   │
├─────────────────────────────────────────────────────────────┤
│  Console（控制台）                                           │
│  - 查看 console.log 输出                                     │
│  - 查看错误信息（红色）                                       │
│  - 直接输入代码测试：game.scene.scenes[0].player.x           │
├─────────────────────────────────────────────────────────────┤
│  Sources（源代码）                                           │
│  - 找到你的 JS 文件                                          │
│  - 点击行号设置断点                                          │
│  - 代码会在断点处暂停                                         │
│  - 查看变量值、调用栈                                         │
│  - 单步执行代码                                              │
├─────────────────────────────────────────────────────────────┤
│  Network（网络）                                             │
│  - 查看资源加载情况                                          │
│  - 图片 404？→ 路径错误                                      │
│  - 加载很慢？→ 文件太大                                      │
├─────────────────────────────────────────────────────────────┤
│  Performance（性能）                                         │
│  - 点击录制，玩一会，停止                                     │
│  - 查看帧率曲线                                              │
│  - 找到卡顿的原因                                            │
└─────────────────────────────────────────────────────────────┘
```

#### 断点调试步骤

```
1. F12 打开开发者工具
2. 切换到 Sources 面板
3. 在左侧找到你的 JS 文件（webpack:// 或 src/）
4. 点击行号设置断点（出现蓝色标记）
5. 刷新页面或触发相关操作
6. 代码会在断点处暂停
7. 查看右侧 Scope 面板中的变量值
8. 使用控制按钮：
   - ▶ 继续执行
   - ⤵ 单步进入
   - ⤴ 单步跳过
   - ⤶ 单步跳出
```

### 1.5 快速定位问题的方法

```javascript
// 方法 1：二分法注释代码
// 注释掉一半代码，看问题是否还在
// 逐步缩小范围，找到问题代码

// 方法 2：添加边界检查
spawnEnemy() {
  const x = -20;
  const y = Phaser.Math.Between(0, 600);

  // 添加检查
  console.log('生成敌人位置:', x, y);
  if (x < -100 || x > 900 || y < -100 || y > 700) {
    console.error('敌人位置异常!');
  }

  // ...
}

// 方法 3：验证对象状态
checkCollisions() {
  this.bullets.getChildren().forEach(bullet => {
    // 验证 bullet 状态
    if (!bullet || !bullet.active) {
      console.warn('无效的子弹对象');
      return;
    }

    // ...
  });
}
```

---

## 2. 常见问题排查

### 2.1 问题速查表

| 现象 | 可能原因 | 排查方法 |
|------|----------|----------|
| 游戏画面全黑 | parent 配置错误 | 检查 `parent` 与 DOM id 是否一致 |
| 游戏画面全黑 | 场景没加载 | 检查 `scene` 配置是否包含场景类 |
| 对象创建但看不见 | 位置在屏幕外 | 打印 x, y 坐标确认 |
| 对象创建但看不见 | 颜色和背景一样 | 换个颜色试试 |
| 对象创建但看不见 | 被其他对象遮挡 | 检查 depth 或创建顺序 |
| 对象不移动 | 没启用物理 | 确认 `this.physics.add.existing()` |
| 对象不移动 | 速度为 0 | 打印 velocity 值 |
| 对象不移动 | 被边界卡住 | 检查 `setCollideWorldBounds` |
| 碰撞不触发 | 碰撞体太小 | 开启 debug 模式查看 |
| 碰撞不触发 | 检测逻辑有误 | 加 console.log 确认执行 |
| 性能卡顿 | update 中创建对象 | 对象应在 create 创建 |
| 性能卡顿 | 对象没销毁 | 检查 destroy 调用 |
| 图片不显示 | 路径错误 | 看 Network 面板是否 404 |
| 图片不显示 | 没在 preload 加载 | 检查 preload 函数 |
| 按键没反应 | 没初始化 cursors | 检查 create 中的初始化 |
| 按键没反应 | 焦点不在游戏 | 点击游戏画面 |

### 2.2 典型错误详解

#### 错误 1：TypeError: Cannot read property 'x' of undefined

```javascript
// 错误代码
update() {
  console.log(this.player.x);  // 报错：player 是 undefined
}

// 原因：player 还没创建就访问了
// 可能是 create 没执行完，或者 player 被销毁了

// 解决方案：检查对象是否存在
update() {
  if (this.player && this.player.active) {
    console.log(this.player.x);
  }
}
```

#### 错误 2：对象创建后立即消失

```javascript
// 错误代码
spawnEnemy() {
  const enemy = this.add.circle(-50, 300, 12, 0xff0000);
  this.physics.add.existing(enemy);
  enemy.body.setCollideWorldBounds(true);  // 问题在这里！
}

// 原因：敌人在屏幕外创建，setCollideWorldBounds 导致被弹回或卡住

// 解决方案：敌人不需要边界碰撞
spawnEnemy() {
  const enemy = this.add.circle(-50, 300, 12, 0xff0000);
  this.physics.add.existing(enemy);
  // 不设置 setCollideWorldBounds
}
```

#### 错误 3：子弹/敌人越来越多，导致卡顿

```javascript
// 错误代码
shootBullet() {
  const bullet = this.add.circle(x, y, 5, 0xffff00);
  this.physics.add.existing(bullet);
  this.bullets.add(bullet);
  // 问题：没有销毁逻辑，子弹永远存在
}

// 解决方案：添加销毁逻辑
shootBullet() {
  const bullet = this.add.circle(x, y, 5, 0xffff00);
  this.physics.add.existing(bullet);
  this.bullets.add(bullet);

  // 方案 1：超时销毁
  this.time.delayedCall(2000, () => {
    if (bullet.active) bullet.destroy();
  });

  // 方案 2：出屏幕销毁（在 update 中检查）
}

// 在 update 中检查出屏幕的对象
update() {
  this.bullets.getChildren().forEach(bullet => {
    if (bullet.x < -50 || bullet.x > 850 ||
        bullet.y < -50 || bullet.y > 650) {
      bullet.destroy();
    }
  });
}
```

#### 错误 4：敌人死亡后报错

```javascript
// 错误代码
checkCollisions() {
  this.enemies.getChildren().forEach(enemy => {
    if (enemy.hp <= 0) {
      enemy.destroy();  // 销毁了
    }
    enemy.x += 1;  // 还在访问已销毁的对象！
  });
}

// 解决方案：先收集，后销毁
checkCollisions() {
  const toDestroy = [];

  this.enemies.getChildren().forEach(enemy => {
    if (enemy.hp <= 0) {
      toDestroy.push(enemy);
    }
  });

  toDestroy.forEach(enemy => {
    this.onEnemyKilled(enemy);
  });
}
```

#### 错误 5：场景切换后数据丢失

```javascript
// 错误：数据存在场景实例上，切换后丢失
class MainScene {
  create() {
    this.score = 0;  // 场景重启后会重置
  }
}

// 解决方案 1：使用 registry（全局数据）
this.registry.set('highScore', score);
const highScore = this.registry.get('highScore');

// 解决方案 2：切换时传递数据
this.scene.start('GameOverScene', { score: this.score });
```

### 2.3 调试检查清单

遇到问题时，按顺序检查：

```
□ 1. 控制台是否有红色错误信息？
□ 2. 对象是否创建成功？（console.log 确认）
□ 3. 对象位置是否在屏幕内？（打印 x, y）
□ 4. 物理是否启用？（this.physics.add.existing）
□ 5. 速度是否设置？（打印 body.velocity）
□ 6. 碰撞体大小是否正确？（debug: true）
□ 7. 代码是否执行到？（加 console.log）
□ 8. 对象是否被意外销毁？（检查 destroy 调用）
□ 9. 资源是否加载成功？（Network 面板）
□ 10. 配置是否正确？（检查 config 文件）
```

---

## 3. 性能优化

### 3.1 性能问题诊断

```javascript
// 添加 FPS 显示
create() {
  this.fpsText = this.add.text(10, 10, '', {
    fontSize: '16px',
    color: '#00ff00'
  });
}

update() {
  this.fpsText.setText(`FPS: ${Math.round(this.game.loop.actualFps)}`);

  // FPS 标准：
  // 60 FPS = 完美
  // 30-60 FPS = 可接受
  // < 30 FPS = 需要优化
}
```

### 3.2 常见性能问题

#### 问题 1：对象数量过多

```javascript
// 错误：不限制对象数量
update() {
  // 每帧都创建新敌人
  this.enemies.add(this.createEnemy());
}

// 解决方案：限制数量
const MAX_ENEMIES = 50;

spawnEnemy() {
  if (this.enemies.getChildren().length >= MAX_ENEMIES) {
    return;  // 达到上限，不再生成
  }
  // ...
}
```

#### 问题 2：在 update 中创建对象

```javascript
// 错误：每帧创建新对象
update() {
  const text = this.add.text(10, 10, 'Score: ' + this.score);
  // 问题：每秒创建 60 个文字对象！
}

// 解决方案：在 create 中创建，update 中只更新
create() {
  this.scoreText = this.add.text(10, 10, 'Score: 0');
}

update() {
  this.scoreText.setText('Score: ' + this.score);
}
```

#### 问题 3：碰撞检测效率低

```javascript
// 低效：双重循环 O(n*m)
this.bullets.getChildren().forEach(bullet => {
  this.enemies.getChildren().forEach(enemy => {
    // 每帧检查所有子弹和所有敌人的组合
  });
});

// 优化方案 1：使用 Phaser 内置碰撞
this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => {
  // Phaser 内部有优化
});

// 优化方案 2：空间分区（高级）
// 只检查相邻区域的对象

// 优化方案 3：提前退出
this.bullets.getChildren().forEach(bullet => {
  if (!bullet.active) return;  // 跳过无效对象

  // 只检查一定范围内的敌人
  this.enemies.getChildren().forEach(enemy => {
    if (!enemy.active) return;

    // 先做简单的距离检查
    if (Math.abs(bullet.x - enemy.x) > 50) return;
    if (Math.abs(bullet.y - enemy.y) > 50) return;

    // 再做精确检查
    const dist = Phaser.Math.Distance.Between(...);
  });
});
```

#### 问题 4：内存泄漏

```javascript
// 检查对象数量是否持续增长
update() {
  if (this.frameCount % 300 === 0) {  // 每 5 秒
    console.log('对象统计:', {
      enemies: this.enemies.getChildren().length,
      bullets: this.bullets.getChildren().length,
      expOrbs: this.expOrbs.getChildren().length
    });
  }
}

// 如果数量持续增长，检查：
// 1. 对象是否正确销毁
// 2. 定时器是否正确清理
// 3. 事件监听是否正确移除
```

### 3.3 优化技巧

```javascript
// 1. 对象池（复用对象而不是销毁/创建）
this.bulletPool = this.add.group({
  classType: Bullet,
  maxSize: 100,
  runChildUpdate: true
});

// 获取对象
const bullet = this.bulletPool.get(x, y);

// 回收对象（不是 destroy，而是 setActive(false)）
bullet.setActive(false);
bullet.setVisible(false);

// 2. 减少 update 中的计算
// 不需要每帧更新的逻辑，用定时器
this.time.addEvent({
  delay: 100,  // 每 100ms 执行一次
  callback: this.updateSlowLogic,
  loop: true
});

// 3. 使用 WebGL 而不是 Canvas
type: Phaser.WEBGL  // 比 Canvas 更快
```

---

## 4. 与 AI 协作开发

### 4.1 需求描述的基本原则

```
1. 明确位置：告诉 AI 代码在哪个文件、哪个函数
2. 说明现状：当前代码是什么样的
3. 描述期望：你想要什么效果
4. 使用术语：用 Phaser 的专业术语
5. 提供约束：有什么限制条件
```

### 4.2 标准需求模板

```markdown
## 需求
[一句话描述要做什么]

## 当前状态
- 文件：[文件路径]
- 函数：[函数名]
- 现有逻辑：[简述当前代码做什么]

## 期望效果
[详细描述期望的行为，最好分步骤]

## 技术约束
- 使用 Phaser 3 的 [具体 API]
- 配置参数放到 config/gameConfig.js
- 在 [create/update/其他] 中实现

## 参考代码（可选）
[现有相似功能的代码位置]
```

### 4.3 不同场景的需求示例

#### 添加新功能

```markdown
## 需求
玩家受伤后有 1 秒无敌时间

## 当前状态
- 文件：web/src/games/survivor/scenes/MainScene.js
- 函数：takeDamage()、checkCollisions()
- 现有逻辑：玩家碰到敌人就扣血，没有无敌机制

## 期望效果
1. 玩家受伤后，设置 isInvincible = true
2. 无敌期间碰到敌人不扣血
3. 无敌期间玩家闪烁（透明度 0.3-1 循环）
4. 1 秒后 isInvincible = false，停止闪烁

## 技术约束
- 无敌时长配置到 gameConfig.js 的 player.invincibleTime
- 闪烁用 this.tweens.add 实现
- 用 this.time.delayedCall 控制无敌结束

## 参考
takeDamage() 中有类似的受伤变红效果
```

#### 修复 Bug

```markdown
## 问题
敌人有时会卡在屏幕左边缘不动

## 复现步骤
1. 开始游戏
2. 玩家移动到屏幕右侧
3. 等待敌人从左边生成
4. 部分敌人会卡在 x ≈ 0 的位置

## 当前代码
- 文件：scenes/MainScene.js
- 生成函数：spawnEnemy()
- 移动函数：updateEnemies()

## 期望
敌人从屏幕外生成，能正常进入屏幕追踪玩家

## 我的猜测
可能是敌人设置了 setCollideWorldBounds(true)，
导致从屏幕外生成时被边界挡住
```

#### 性能优化

```markdown
## 问题
游戏运行 2-3 分钟后明显卡顿

## 观察
- 开局：60 FPS
- 2 分钟后：30-40 FPS
- 3 分钟后：20 FPS 以下
- 敌人数量持续增加

## 当前代码
- 敌人生成：spawnEnemy()，每 2 秒生成
- 敌人销毁：onEnemyKilled() 调用 enemy.destroy()
- 碰撞检测：checkCollisions() 双重 forEach

## 需要帮助
1. 排查是否有对象没被正确销毁
2. 碰撞检测是否可以优化
3. 是否需要限制同屏敌人数量
```

#### 添加 UI

```markdown
## 需求
在游戏 UI 上显示当前击杀数

## 当前状态
- UI 文件：scenes/UIScene.js
- 数据来源：MainScene 的 this.killCount
- 现有 UI：血条、等级、时间（通过 updateUI 事件传递数据）

## 期望效果
1. 在屏幕右上角显示 "击杀: 0"
2. 每次击杀敌人时数字更新
3. 样式与现有时间显示一致

## 技术约束
- 数据通过现有的 events.emit('updateUI', data) 传递
- 文字样式参考 timeText 的样式
```

### 4.4 与 AI 协作的最佳实践

```
1. 一次只做一件事
   ❌ "添加技能系统、道具系统和商店"
   ✅ "添加一个技能：玩家按空格释放范围攻击"

2. 提供上下文
   ❌ "代码报错了"
   ✅ "运行时控制台报错 TypeError: Cannot read property 'x' of undefined，
       发生在 MainScene.js 第 150 行的 checkCollisions 函数"

3. 确认后再继续
   - AI 修改代码后，先运行测试
   - 发现问题再反馈，而不是让 AI 一次写完所有功能

4. 保存工作进度
   - 重要修改前先 git commit
   - 方便回滚错误的修改
```

---

## 5. 实战练习（带答案）

### 5.1 练习 1：修改玩家颜色（⭐）

**任务**：把玩家从蓝色改成绿色

**文件**：`config/gameConfig.js`

**答案**：
```javascript
player: {
  speed: 200,
  hp: 100,
  size: 15,
  color: '0x00ff00'  // 蓝色 0x4488ff 改成 绿色 0x00ff00
},
```

### 5.2 练习 2：敌人死亡闪白（⭐⭐）

**任务**：敌人被击杀前闪一下白色再消失

**文件**：`scenes/MainScene.js`

**函数**：`onEnemyKilled()`

**答案**：
```javascript
onEnemyKilled(enemy) {
  // 1. 变白
  enemy.setFillStyle(0xffffff);

  // 2. 50ms 后再执行原来的逻辑
  this.time.delayedCall(50, () => {
    // 生成经验球
    const orb = this.add.circle(
      enemy.x, enemy.y,
      CONFIG.exp.orbSize,
      parseInt(CONFIG.exp.orbColor)
    );
    this.physics.add.existing(orb);
    this.expOrbs.add(orb);
    orb.value = CONFIG.exp.baseValue + Math.floor(this.level / 3);

    this.killCount++;
    enemy.destroy();
  });
}
```

### 5.3 练习 3：玩家无敌时间（⭐⭐⭐）

**任务**：玩家受伤后 1 秒内无敌，期间闪烁

**步骤**：

**1. 添加配置** (`config/gameConfig.js`)：
```javascript
player: {
  speed: 200,
  hp: 100,
  size: 15,
  color: '0x4488ff',
  invincibleTime: 1000  // 新增：无敌时间 1 秒
},
```

**2. 在 create 中初始化** (`scenes/MainScene.js`)：
```javascript
create() {
  // ... 原有代码 ...

  // 新增：无敌状态
  this.isInvincible = false;
}
```

**3. 修改 takeDamage 函数**：
```javascript
takeDamage(damage) {
  // 新增：无敌检测
  if (this.isInvincible) return;

  this.playerHP -= damage;

  // 新增：进入无敌状态
  this.isInvincible = true;

  // 闪烁效果（替换原来的变红效果）
  this.tweens.add({
    targets: this.player,
    alpha: 0.3,
    duration: 100,
    yoyo: true,
    repeat: 4
  });

  // 无敌时间结束
  this.time.delayedCall(CONFIG.player.invincibleTime, () => {
    this.isInvincible = false;
    this.player.setAlpha(1);  // 确保恢复不透明
  });

  if (this.playerHP <= 0) {
    this.gameOver();
  }
}
```

### 5.4 练习 4：添加 Boss 敌人（⭐⭐⭐⭐）

**任务**：每 60 秒生成一个 Boss（紫色、体型大、血厚、移动慢）

**步骤**：

**1. 添加配置** (`config/gameConfig.js`)：
```javascript
// 新增 boss 配置
boss: {
  hp: 200,
  speed: 30,
  size: 30,
  color: '0x8800ff',
  damage: 30,
  expValue: 20,
  spawnInterval: 60000
},
```

**2. 在 create 中添加定时器** (`scenes/MainScene.js`)：
```javascript
create() {
  // ... 原有代码 ...

  // 新增：Boss 生成定时器
  this.time.addEvent({
    delay: CONFIG.boss.spawnInterval,
    callback: this.spawnBoss,
    callbackScope: this,
    loop: true
  });
}
```

**3. 添加 spawnBoss 函数**：
```javascript
spawnBoss() {
  // 从随机边缘生成
  const side = Phaser.Math.Between(0, 3);
  let x, y;
  const W = CONFIG.game.width;
  const H = CONFIG.game.height;

  switch (side) {
    case 0: x = Phaser.Math.Between(0, W); y = -50; break;
    case 1: x = W + 50; y = Phaser.Math.Between(0, H); break;
    case 2: x = Phaser.Math.Between(0, W); y = H + 50; break;
    default: x = -50; y = Phaser.Math.Between(0, H);
  }

  // 创建 Boss（紫色大圆）
  const boss = this.add.circle(x, y, CONFIG.boss.size, parseInt(CONFIG.boss.color));
  this.physics.add.existing(boss);
  this.enemies.add(boss);

  // 设置属性
  boss.hp = CONFIG.boss.hp;
  boss.maxHp = CONFIG.boss.hp;
  boss.speed = CONFIG.boss.speed;
  boss.damage = CONFIG.boss.damage;
  boss.isBoss = true;
  boss.expValue = CONFIG.boss.expValue;

  console.log('Boss 出现！');
}
```

**4. 修改 onEnemyKilled 支持 Boss 经验**：
```javascript
onEnemyKilled(enemy) {
  // 闪白效果...

  this.time.delayedCall(50, () => {
    const orb = this.add.circle(
      enemy.x, enemy.y,
      CONFIG.exp.orbSize,
      parseInt(CONFIG.exp.orbColor)
    );
    this.physics.add.existing(orb);
    this.expOrbs.add(orb);

    // 修改：Boss 给更多经验
    orb.value = enemy.isBoss
      ? enemy.expValue
      : CONFIG.exp.baseValue + Math.floor(this.level / 3);

    this.killCount++;
    enemy.destroy();
  });
}
```

---

## 6. 进阶练习

完成基础练习后，可以尝试以下进阶任务：

| 任务 | 难度 | 描述 |
|------|------|------|
| 屏幕震动 | ⭐⭐ | 玩家受伤时屏幕震动，用 `this.cameras.main.shake()` |
| 经验球吸附 | ⭐⭐ | 玩家靠近经验球时自动吸附飞向玩家 |
| 多种子弹 | ⭐⭐⭐ | 添加散射、穿透等不同类型子弹 |
| 技能系统 | ⭐⭐⭐ | 按空格释放范围攻击（有冷却） |
| 敌人类型 | ⭐⭐⭐ | 添加远程敌人（会发射子弹） |
| 存档功能 | ⭐⭐⭐⭐ | 使用 localStorage 保存最高分 |
| 暂停菜单 | ⭐⭐⭐⭐ | 按 ESC 暂停，显示暂停界面 |

---

## 7. 下一步学习建议

### 7.1 巩固所学

1. **多做练习**：完成所有练习任务
2. **读源码**：仔细阅读 Survivor 完整代码
3. **改代码**：尝试添加自己想要的功能

### 7.2 扩展学习

1. **Phaser 官方示例**：https://phaser.io/examples
2. **Phaser 官方文档**：https://phaser.io/docs
3. **开源游戏项目**：GitHub 搜索 "phaser game"

### 7.3 实践项目建议

尝试从零开发一个新游戏：

| 游戏类型 | 核心机制 | 难度 |
|----------|----------|------|
| 打地鼠 | 随机生成目标、点击消除 | ⭐ |
| 接金币 | 下落物体、左右移动接取 | ⭐⭐ |
| 消消乐 | 网格系统、匹配消除 | ⭐⭐⭐ |
| 跑酷 | 无限滚动、跳跃障碍 | ⭐⭐⭐ |
| 塔防 | 路径规划、放置防御塔 | ⭐⭐⭐⭐ |

### 7.4 与 AI 协作开发新游戏

```markdown
## 需求
开发一个打地鼠游戏

## 游戏规则
1. 3x3 的网格，随机一个格子出现地鼠
2. 玩家点击地鼠得 1 分
3. 地鼠 1 秒后消失
4. 游戏时间 30 秒，时间到显示最终分数

## 技术要求
1. 按照 Survivor 的项目结构
2. 使用 Phaser 3
3. 配置参数放到 gameConfig.js

## 请先给出实现方案，等我确认后再写代码
```

---

## 版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.0 | 2025-01-30 | 初始版本 |

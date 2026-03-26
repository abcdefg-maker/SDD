# Day 2：Phaser 3 核心 API

> 本文档是游戏开发 3 天速成方案的第二天内容，详细讲解 Phaser 3 最常用的 API。
>
> 学习目标：掌握最常用的 20% API，覆盖 80% 的游戏开发场景

---

## 目录

1. [游戏对象创建](#1-游戏对象创建)
2. [物理系统](#2-物理系统)
3. [输入处理](#3-输入处理)
4. [定时器与时间](#4-定时器与时间)
5. [场景管理](#5-场景管理)
6. [动画系统](#6-动画系统)
7. [音频系统](#7-音频系统)
8. [常用代码模式](#8-常用代码模式)
9. [API 速查表](#9-api-速查表)
10. [练习任务](#10-练习任务)

---

## 1. 游戏对象创建

> 游戏对象（GameObject）是场景中所有可见元素的基类

### 1.1 基础图形

#### 圆形（Circle）

```javascript
// 创建圆形
// 参数：x, y, 半径, 颜色（16进制数字）
this.circle = this.add.circle(400, 300, 50, 0xff0000);

// 颜色格式说明
// 0xff0000 = 红色
// 0x00ff00 = 绿色
// 0x0000ff = 蓝色
// 0xffffff = 白色
// 0x000000 = 黑色

// 常用方法
this.circle.setPosition(100, 200);      // 设置位置
this.circle.setFillStyle(0x00ff00);     // 改变颜色
this.circle.setAlpha(0.5);              // 设置透明度（0-1）
this.circle.setScale(2);                // 缩放（2倍大）
this.circle.setVisible(false);          // 隐藏
this.circle.setDepth(10);               // 设置层级（数字越大越上层）

// 直接修改属性
this.circle.x = 100;
this.circle.y = 200;
this.circle.alpha = 0.5;

// Survivor 中的应用
this.player = this.add.circle(
  400, 300,                           // 位置：画布中心
  CONFIG.player.size,                 // 半径：从配置读取
  parseInt(CONFIG.player.color)       // 颜色：字符串转数字
);
```

#### 矩形（Rectangle）

```javascript
// 创建矩形
// 参数：x, y, 宽度, 高度, 颜色
this.rect = this.add.rectangle(400, 300, 100, 50, 0x00ff00);

// 注意：x, y 是矩形中心点的坐标，不是左上角

// 如果想让 x, y 是左上角，设置原点
this.rect.setOrigin(0, 0);  // 原点设为左上角

// 常用方法（与圆形类似）
this.rect.setFillStyle(0xff0000);       // 改变填充色
this.rect.setStrokeStyle(2, 0xffffff);  // 设置边框（宽度, 颜色）
this.rect.setSize(200, 100);            // 改变尺寸

// 用于 UI 背景
const hpBarBg = this.add.rectangle(110, 25, 200, 20, 0x333333);
```

#### 线条（Line）

```javascript
// 创建线条
// 参数：x, y, x1, y1, x2, y2, 颜色
this.line = this.add.line(0, 0, 0, 0, 100, 100, 0xffffff);

// 更简单的方式
const graphics = this.add.graphics();
graphics.lineStyle(2, 0xffffff);  // 线宽, 颜色
graphics.lineBetween(0, 0, 100, 100);  // 起点到终点
```

### 1.2 图片与精灵

#### 静态图片（Image）

```javascript
// 步骤 1：在 preload 中加载
preload() {
  this.load.image('background', 'assets/bg.png');
  this.load.image('player', 'assets/player.png');
}

// 步骤 2：在 create 中创建
create() {
  // 创建图片
  this.bg = this.add.image(400, 300, 'background');

  // 常用方法
  this.bg.setScale(0.5);           // 缩放
  this.bg.setAngle(45);            // 旋转角度（度）
  this.bg.setRotation(Math.PI/4);  // 旋转角度（弧度）
  this.bg.setFlipX(true);          // 水平翻转
  this.bg.setFlipY(true);          // 垂直翻转
  this.bg.setTint(0xff0000);       // 着色
  this.bg.clearTint();             // 清除着色
}
```

#### 精灵（Sprite）

```javascript
// 精灵可以播放动画，比 Image 功能更多

// 加载精灵图集（多帧图片）
preload() {
  this.load.spritesheet('player', 'assets/player.png', {
    frameWidth: 32,   // 每帧宽度
    frameHeight: 32   // 每帧高度
  });
}

create() {
  // 创建精灵
  this.player = this.add.sprite(400, 300, 'player');

  // 创建动画
  this.anims.create({
    key: 'walk',           // 动画名称
    frames: this.anims.generateFrameNumbers('player', {
      start: 0,            // 起始帧
      end: 3               // 结束帧
    }),
    frameRate: 10,         // 帧率（每秒播放帧数）
    repeat: -1             // 循环次数（-1 无限循环）
  });

  // 播放动画
  this.player.play('walk');

  // 停止动画
  this.player.stop();

  // 播放一次
  this.player.play('attack');  // repeat 设为 0
}
```

### 1.3 文字（Text）

```javascript
// 创建文字
this.scoreText = this.add.text(10, 10, 'Score: 0', {
  fontSize: '24px',        // 字体大小
  fontFamily: 'Arial',     // 字体
  color: '#ffffff',        // 颜色（CSS 格式）
  fontStyle: 'bold',       // 粗体
  align: 'center',         // 对齐方式
  backgroundColor: '#000', // 背景色
  padding: { x: 10, y: 5 } // 内边距
});

// 更新文字
this.scoreText.setText('Score: 100');
this.scoreText.setText(`HP: ${hp}/${maxHP}`);  // 模板字符串

// 设置原点（用于对齐）
this.scoreText.setOrigin(0.5);      // 中心对齐
this.scoreText.setOrigin(0, 0);     // 左上角（默认）
this.scoreText.setOrigin(1, 0);     // 右上角
this.scoreText.setOrigin(0.5, 1);   // 底部中心

// 修改样式
this.scoreText.setFontSize(32);
this.scoreText.setColor('#ff0000');
this.scoreText.setStroke('#000000', 4);  // 描边

// 多行文字
this.infoText = this.add.text(10, 10, '', {
  fontSize: '16px',
  color: '#ffffff',
  lineSpacing: 5  // 行间距
});
this.infoText.setText('第一行\n第二行\n第三行');

// 或者用数组
this.infoText.setText([
  '第一行',
  '第二行',
  '第三行'
].join('\n'));

// Survivor 中的应用
this.hpText = this.add.text(110, 25, 'HP: 100/100', {
  fontSize: '14px',
  color: '#ffffff'
});
this.hpText.setOrigin(0.5);  // 居中
```

### 1.4 图形绘制（Graphics）

```javascript
// Graphics 用于动态绘制，如血条、进度条

// 创建 Graphics 对象
this.graphics = this.add.graphics();

// ===== 填充矩形 =====
this.graphics.fillStyle(0xff0000, 1);    // 颜色, 透明度
this.graphics.fillRect(10, 10, 200, 20); // x, y, 宽, 高

// ===== 填充圆形 =====
this.graphics.fillStyle(0x00ff00);
this.graphics.fillCircle(100, 100, 50);  // x, y, 半径

// ===== 描边矩形 =====
this.graphics.lineStyle(2, 0xffffff);    // 线宽, 颜色
this.graphics.strokeRect(10, 10, 200, 20);

// ===== 描边圆形 =====
this.graphics.strokeCircle(100, 100, 50);

// ===== 清空并重绘（用于更新血条） =====
updateHPBar(current, max) {
  this.hpBar.clear();  // 清空之前的绘制

  const ratio = current / max;
  const width = 200 * ratio;

  // 根据血量变色
  let color = 0x00ff00;  // 绿色
  if (ratio < 0.3) color = 0xff0000;       // 红色
  else if (ratio < 0.6) color = 0xffaa00;  // 橙色

  this.hpBar.fillStyle(color);
  this.hpBar.fillRect(10, 10, width, 20);
}

// ===== 绘制路径 =====
this.graphics.beginPath();
this.graphics.moveTo(0, 0);
this.graphics.lineTo(100, 0);
this.graphics.lineTo(100, 100);
this.graphics.closePath();  // 闭合路径
this.graphics.strokePath(); // 描边
this.graphics.fillPath();   // 填充
```

### 1.5 分组（Group）

```javascript
// 分组用于管理同类对象（敌人、子弹等）

// ===== 创建分组 =====
this.enemies = this.add.group();
this.bullets = this.add.group();

// ===== 添加对象到分组 =====
const enemy = this.add.circle(100, 100, 10, 0xff0000);
this.enemies.add(enemy);

// 创建并自动添加到分组
const bullet = this.enemies.create(x, y, 'bullet');

// ===== 遍历分组中的对象 =====
this.enemies.getChildren().forEach(enemy => {
  enemy.x += 1;  // 所有敌人向右移动
});

// ===== 获取对象数量 =====
const count = this.enemies.getChildren().length;

// ===== 销毁对象 =====
enemy.destroy();  // 从场景和分组中移除

// ===== 清空分组 =====
this.enemies.clear(true, true);  // (removeFromScene, destroyChild)

// ===== 获取第一个/随机对象 =====
const first = this.enemies.getFirst();
const random = Phaser.Utils.Array.GetRandom(this.enemies.getChildren());

// ===== 设置分组默认属性 =====
this.bullets = this.add.group({
  defaultKey: 'bullet',
  maxSize: 50  // 最大数量
});

// Survivor 中的应用
create() {
  this.enemies = this.add.group();
  this.bullets = this.add.group();
  this.expOrbs = this.add.group();
}

checkCollisions() {
  this.bullets.getChildren().forEach(bullet => {
    this.enemies.getChildren().forEach(enemy => {
      // 检测碰撞
    });
  });
}
```

### 1.6 容器（Container）

```javascript
// 容器可以将多个对象组合在一起，统一移动/缩放/旋转

// 创建容器
const container = this.add.container(400, 300);

// 添加子对象
const body = this.add.circle(0, 0, 20, 0x00ff00);
const eye1 = this.add.circle(-8, -5, 5, 0x000000);
const eye2 = this.add.circle(8, -5, 5, 0x000000);

container.add([body, eye1, eye2]);

// 移动容器（所有子对象一起移动）
container.x = 500;
container.y = 400;

// 旋转容器
container.rotation = Math.PI / 4;

// 缩放容器
container.setScale(2);
```

---

## 2. 物理系统

> Phaser 提供两种物理引擎：Arcade（简单高效）和 Matter（复杂真实）
> 我们使用 Arcade 物理引擎，适合大多数 2D 游戏

### 2.1 启用物理

```javascript
// 方式 1：给已有对象添加物理
const player = this.add.circle(400, 300, 15, 0x4488ff);
this.physics.add.existing(player);

// 方式 2：直接创建物理对象
const player = this.physics.add.sprite(400, 300, 'player');
const player = this.physics.add.image(400, 300, 'player');

// 启用物理后，对象有了 body 属性
console.log(player.body);  // Phaser.Physics.Arcade.Body
```

### 2.2 速度控制

```javascript
// 获取物理 body
const body = this.player.body;

// ===== 设置速度 =====
body.setVelocity(100, 50);     // 同时设置 x 和 y
body.setVelocityX(100);        // 只设置 x
body.setVelocityY(-100);       // 只设置 y（负数向上）
body.setVelocity(0);           // 停止移动

// 速度方向：
// x > 0 → 向右
// x < 0 → 向左
// y > 0 → 向下
// y < 0 → 向上

// ===== 获取当前速度 =====
const vx = body.velocity.x;
const vy = body.velocity.y;

// ===== 设置最大速度 =====
body.setMaxVelocity(200, 200);  // 限制最大速度

// ===== 设置阻力（减速） =====
body.setDrag(100);        // 统一阻力
body.setDragX(100);       // x 方向阻力
body.setDragY(100);       // y 方向阻力

// ===== 设置加速度 =====
body.setAcceleration(100, 0);  // 持续加速

// Survivor 中的应用
handlePlayerMovement() {
  const body = this.player.body;
  body.setVelocity(0);  // 先停止

  let vx = 0, vy = 0;
  if (this.cursors.left.isDown) vx = -1;
  if (this.cursors.right.isDown) vx = 1;
  if (this.cursors.up.isDown) vy = -1;
  if (this.cursors.down.isDown) vy = 1;

  // 斜向移动时保持匀速
  if (vx !== 0 && vy !== 0) {
    vx *= 0.707;
    vy *= 0.707;
  }

  body.setVelocity(vx * this.playerSpeed, vy * this.playerSpeed);
}
```

### 2.3 边界与碰撞

```javascript
// ===== 世界边界碰撞 =====
body.setCollideWorldBounds(true);   // 不允许出边界
body.setCollideWorldBounds(false);  // 允许出边界

// ===== 设置弹跳 =====
body.setBounce(0.5);      // 碰撞后反弹（0-1）
body.setBounceX(0.5);     // x 方向反弹
body.setBounceY(0.5);     // y 方向反弹

// ===== 设置物理体大小 =====
// 默认物理体大小等于对象大小，可以调整
body.setSize(32, 32);           // 设置宽高
body.setOffset(10, 10);         // 设置偏移
body.setCircle(16);             // 设置为圆形碰撞体

// ===== 设置是否可移动 =====
body.setImmovable(true);  // 不可移动（如墙壁）

// ===== 设置质量 =====
body.setMass(2);  // 影响碰撞时的反作用力
```

### 2.4 碰撞检测

```javascript
// ===== 方式 1：物理引擎自动检测 =====

// collider - 物理碰撞（会产生反弹）
this.physics.add.collider(player, enemies, (player, enemy) => {
  console.log('碰撞了');
});

// overlap - 重叠检测（穿透，不反弹）
this.physics.add.overlap(player, coins, (player, coin) => {
  coin.destroy();  // 捡起金币
});

// 分组之间的碰撞
this.physics.add.collider(bullets, enemies, this.onBulletHit, null, this);

onBulletHit(bullet, enemy) {
  bullet.destroy();
  enemy.hp -= 10;
}

// ===== 方式 2：手动计算距离（Survivor 使用这种方式） =====

checkCollisions() {
  this.bullets.getChildren().forEach(bullet => {
    this.enemies.getChildren().forEach(enemy => {
      // 计算距离
      const dist = Phaser.Math.Distance.Between(
        bullet.x, bullet.y,
        enemy.x, enemy.y
      );

      // 判断是否碰撞
      if (dist < bullet.radius + enemy.radius) {
        enemy.hp -= bullet.damage;
        bullet.destroy();

        if (enemy.hp <= 0) {
          this.onEnemyKilled(enemy);
        }
      }
    });
  });
}
```

### 2.5 数学工具（重要！）

```javascript
// ===== 计算两点距离 =====
const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);

// 应用：判断是否在攻击范围
if (dist < this.attackRange) {
  this.attack(target);
}

// ===== 计算两点角度 =====
const angle = Phaser.Math.Angle.Between(x1, y1, x2, y2);
// 返回弧度值（-π 到 π）

// 应用：让子弹飞向目标
const vx = Math.cos(angle) * bulletSpeed;
const vy = Math.sin(angle) * bulletSpeed;
bullet.body.setVelocity(vx, vy);

// ===== 弧度与角度转换 =====
const degrees = Phaser.Math.RadToDeg(radians);
const radians = Phaser.Math.DegToRad(degrees);

// ===== 随机数 =====
Phaser.Math.Between(1, 10);         // 随机整数 1-10（包含两端）
Phaser.Math.FloatBetween(0, 1);     // 随机小数 0-1

// ===== 限制范围 =====
Phaser.Math.Clamp(value, min, max);
// 例：Phaser.Math.Clamp(hp, 0, maxHP)  // 确保 hp 在 0-maxHP 之间

// ===== 线性插值 =====
Phaser.Math.Linear(a, b, t);  // a 和 b 之间，t 是比例（0-1）

// ===== 向量操作 =====
const vec = new Phaser.Math.Vector2(x, y);
vec.normalize();           // 单位向量
vec.scale(speed);          // 缩放
vec.length();              // 长度
vec.angle();               // 角度
```

### 2.6 Survivor 中的物理应用

```javascript
// 1. 玩家移动
handlePlayerMovement() {
  const body = this.player.body;
  body.setVelocity(0);

  let vx = 0, vy = 0;
  if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
  if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
  if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
  if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

  // 斜向移动归一化（保持匀速）
  if (vx !== 0 && vy !== 0) {
    vx *= 0.707;
    vy *= 0.707;
  }

  body.setVelocity(vx * this.playerSpeed, vy * this.playerSpeed);
}

// 2. 敌人追踪玩家
updateEnemies() {
  this.enemies.getChildren().forEach(enemy => {
    // 计算朝向玩家的角度
    const angle = Phaser.Math.Angle.Between(
      enemy.x, enemy.y,
      this.player.x, this.player.y
    );

    // 按角度方向移动
    enemy.body.setVelocity(
      Math.cos(angle) * enemy.speed,
      Math.sin(angle) * enemy.speed
    );
  });
}

// 3. 发射子弹
shootBullet(target) {
  const bullet = this.add.circle(
    this.player.x, this.player.y,
    CONFIG.attack.bulletSize,
    parseInt(CONFIG.attack.bulletColor)
  );
  this.physics.add.existing(bullet);
  this.bullets.add(bullet);

  bullet.damage = this.attackDamage;

  // 计算朝向目标的角度
  const angle = Phaser.Math.Angle.Between(
    this.player.x, this.player.y,
    target.x, target.y
  );

  // 设置速度
  bullet.body.setVelocity(
    Math.cos(angle) * CONFIG.attack.bulletSpeed,
    Math.sin(angle) * CONFIG.attack.bulletSpeed
  );

  // 1秒后自动销毁
  this.time.delayedCall(1000, () => {
    if (bullet.active) bullet.destroy();
  });
}
```

---

## 3. 输入处理

### 3.1 键盘输入

#### 方向键（内置）

```javascript
create() {
  // 创建方向键对象
  this.cursors = this.input.keyboard.createCursorKeys();
  // 包含：up, down, left, right, space, shift
}

update() {
  // 检测按键状态
  if (this.cursors.left.isDown) {
    // 左箭头按下中
  }

  if (this.cursors.right.isDown) {
    // 右箭头按下中
  }

  if (this.cursors.up.isDown) {
    // 上箭头按下中
  }

  if (this.cursors.down.isDown) {
    // 下箭头按下中
  }

  if (this.cursors.space.isDown) {
    // 空格按下中
  }
}
```

#### 自定义按键

```javascript
create() {
  // 方式 1：使用 KeyCodes
  this.wasd = {
    W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
    A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
    S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
    D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
  };

  // 方式 2：使用字符串
  this.keyW = this.input.keyboard.addKey('W');
  this.keySpace = this.input.keyboard.addKey('SPACE');
  this.keyEsc = this.input.keyboard.addKey('ESC');
}

update() {
  if (this.wasd.W.isDown) {
    // W 键按下
  }
}
```

#### 按键事件

```javascript
create() {
  // 监听特定按键
  this.input.keyboard.on('keydown-SPACE', () => {
    console.log('空格按下');
    this.jump();
  });

  this.input.keyboard.on('keyup-SPACE', () => {
    console.log('空格松开');
  });

  // 监听所有按键
  this.input.keyboard.on('keydown', (event) => {
    console.log('按键:', event.key, event.keyCode);
  });

  // ESC 暂停游戏
  this.input.keyboard.on('keydown-ESC', () => {
    this.scene.pause();
    this.scene.launch('PauseScene');
  });
}
```

#### 刚按下/刚松开（只触发一次）

```javascript
update() {
  // isDown 每帧都会返回 true（按住期间）
  // JustDown 只在按下瞬间返回 true

  if (Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
    // 空格刚刚按下（只触发一次）
    this.shoot();
  }

  if (Phaser.Input.Keyboard.JustUp(this.cursors.space)) {
    // 空格刚刚松开
  }
}
```

### 3.2 鼠标/触摸输入

#### 点击事件

```javascript
create() {
  // 点击/触摸开始
  this.input.on('pointerdown', (pointer) => {
    console.log('点击位置:', pointer.x, pointer.y);
    console.log('世界坐标:', pointer.worldX, pointer.worldY);
    console.log('是否左键:', pointer.leftButtonDown());
    console.log('是否右键:', pointer.rightButtonDown());
  });

  // 松开
  this.input.on('pointerup', (pointer) => {
    console.log('松开');
  });

  // 移动
  this.input.on('pointermove', (pointer) => {
    // 鼠标移动时持续触发
  });

  // 拖拽
  this.input.on('drag', (pointer, gameObject, dragX, dragY) => {
    gameObject.x = dragX;
    gameObject.y = dragY;
  });
}
```

#### 在 update 中获取鼠标状态

```javascript
update() {
  // 获取当前指针
  const pointer = this.input.activePointer;

  // 鼠标位置
  const x = pointer.x;
  const y = pointer.y;

  // 是否按下
  if (pointer.isDown) {
    // 鼠标按下中
  }

  // 让玩家朝向鼠标
  const angle = Phaser.Math.Angle.Between(
    this.player.x, this.player.y,
    pointer.x, pointer.y
  );
  this.player.rotation = angle;
}
```

#### 点击游戏对象

```javascript
create() {
  // 创建可交互的对象
  const button = this.add.rectangle(400, 300, 100, 50, 0x4444ff);
  button.setInteractive();  // 启用交互

  // 点击事件
  button.on('pointerdown', () => {
    console.log('按钮被点击');
  });

  // 悬停效果
  button.on('pointerover', () => {
    button.setFillStyle(0x6666ff);  // 悬停变亮
  });

  button.on('pointerout', () => {
    button.setFillStyle(0x4444ff);  // 恢复
  });

  // 拖拽
  button.setInteractive({ draggable: true });
  button.on('drag', (pointer, dragX, dragY) => {
    button.x = dragX;
    button.y = dragY;
  });
}
```

### 3.3 游戏手柄

```javascript
create() {
  // 获取手柄
  const pad = this.input.gamepad.getPad(0);

  if (pad) {
    // 监听按钮
    pad.on('down', (index, value, button) => {
      console.log('按钮按下:', index);
    });
  }
}

update() {
  const pad = this.input.gamepad.getPad(0);

  if (pad) {
    // 左摇杆
    const leftX = pad.leftStick.x;  // -1 到 1
    const leftY = pad.leftStick.y;

    // 按钮
    if (pad.A) {
      // A 键按下
    }
  }
}
```

---

## 4. 定时器与时间

### 4.1 延迟执行（一次性）

```javascript
// 基本用法
this.time.delayedCall(1000, () => {
  console.log('1秒后执行');
});

// 带参数
this.time.delayedCall(500, (arg1, arg2) => {
  console.log(arg1, arg2);  // '参数1' '参数2'
}, ['参数1', '参数2']);

// 带作用域
this.time.delayedCall(1000, this.someMethod, [], this);

// 实际应用：受伤闪烁
takeDamage(damage) {
  this.playerHP -= damage;

  // 变红
  this.player.setFillStyle(0xff0000);

  // 100ms 后恢复
  this.time.delayedCall(100, () => {
    if (this.player.active) {
      this.player.setFillStyle(parseInt(CONFIG.player.color));
    }
  });
}

// 实际应用：子弹超时销毁
shootBullet() {
  const bullet = this.createBullet();

  this.time.delayedCall(1000, () => {
    if (bullet.active) {
      bullet.destroy();
    }
  });
}
```

### 4.2 循环定时器

```javascript
// 创建循环定时器
this.spawnTimer = this.time.addEvent({
  delay: 2000,              // 间隔（毫秒）
  callback: this.spawnEnemy,
  callbackScope: this,
  loop: true                // 循环
});

// 停止定时器
this.spawnTimer.remove();
this.spawnTimer.destroy();

// 暂停/恢复
this.spawnTimer.paused = true;
this.spawnTimer.paused = false;

// 执行指定次数
this.time.addEvent({
  delay: 1000,
  callback: () => console.log('执行'),
  repeat: 5  // 重复 5 次（总共执行 6 次）
});

// 获取定时器信息
console.log(this.spawnTimer.getProgress());      // 当前进度 0-1
console.log(this.spawnTimer.getElapsed());       // 已过时间
console.log(this.spawnTimer.getRemaining());     // 剩余时间
console.log(this.spawnTimer.getRepeatCount());   // 剩余重复次数
```

### 4.3 基于时间的逻辑（update 中）

```javascript
// ===== 冷却时间判断 =====
create() {
  this.lastAttackTime = 0;
  this.attackCooldown = 500;  // 500ms
}

update(time, delta) {
  // time: 游戏启动至今的总毫秒数
  // delta: 上一帧到现在的毫秒数（约 16.67ms）

  // 检查冷却
  if (time - this.lastAttackTime >= this.attackCooldown) {
    if (this.shouldAttack()) {
      this.attack();
      this.lastAttackTime = time;  // 记录攻击时间
    }
  }
}

// ===== 累计时间 =====
create() {
  this.gameTime = 0;
}

update(time, delta) {
  this.gameTime += delta;

  // 转换为秒
  const seconds = Math.floor(this.gameTime / 1000);

  // 格式化时间
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const timeStr = `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// ===== 每隔一段时间执行 =====
create() {
  this.lastLogTime = 0;
}

update(time, delta) {
  // 每秒打印一次（避免 update 刷屏）
  if (time - this.lastLogTime >= 1000) {
    console.log('每秒执行');
    this.lastLogTime = time;
  }
}
```

### 4.4 Survivor 中的时间应用

```javascript
// 自动攻击冷却
handleAutoAttack(time) {
  if (time - this.lastAttackTime < this.attackCooldown) {
    return;  // 还在冷却中
  }

  const target = this.findNearestEnemy();
  if (target) {
    this.shootBullet(target);
    this.lastAttackTime = time;
  }
}

// 敌人生成加速
handleEnemySpawn(time) {
  // 随时间推移，生成间隔缩短
  const adjustedCooldown = Math.max(
    CONFIG.enemy.minSpawnCooldown,
    CONFIG.enemy.spawnCooldown - this.gameTime / CONFIG.enemy.spawnAcceleration
  );

  if (time - this.lastSpawnTime < adjustedCooldown) {
    return;
  }

  // 生成数量随时间增加
  const spawnCount = 1 + Math.floor(this.gameTime / 30000);
  for (let i = 0; i < spawnCount; i++) {
    this.spawnEnemy();
  }

  this.lastSpawnTime = time;
}
```

---

## 5. 场景管理

### 5.1 场景切换

```javascript
// ===== 启动场景（并行运行） =====
// 当前场景继续运行
this.scene.launch('UIScene');

// ===== 切换场景 =====
// 停止当前场景，启动新场景
this.scene.start('GameOverScene');

// 带参数切换
this.scene.start('GameOverScene', {
  score: this.score,
  level: this.level,
  time: this.gameTime
});

// 在新场景接收参数
create(data) {
  console.log(data.score);   // 接收到的数据
  console.log(data.level);
}

// ===== 重启场景 =====
this.scene.restart();

// 带参数重启
this.scene.restart({ lives: this.lives - 1 });

// ===== 暂停/恢复 =====
this.scene.pause();           // 暂停当前场景
this.scene.pause('MainScene'); // 暂停指定场景
this.scene.resume('MainScene');

// ===== 停止场景 =====
this.scene.stop();            // 停止当前场景
this.scene.stop('UIScene');   // 停止指定场景

// ===== 睡眠/唤醒 =====
this.scene.sleep('MainScene');  // 睡眠（不更新，不渲染，但保持状态）
this.scene.wake('MainScene');   // 唤醒
```

### 5.2 场景间通信

```javascript
// ===== 方式 1：事件通信 =====

// 发送方（MainScene）
this.events.emit('playerDied', { score: this.score });
this.events.emit('updateUI', { hp: this.hp, level: this.level });

// 接收方（UIScene）
create() {
  const mainScene = this.scene.get('MainScene');

  mainScene.events.on('updateUI', (data) => {
    this.hpText.setText(`HP: ${data.hp}`);
  });

  mainScene.events.on('playerDied', (data) => {
    this.showGameOver(data.score);
  });
}

// 移除监听
mainScene.events.off('updateUI', this.onUpdateUI, this);

// ===== 方式 2：直接访问 =====
const uiScene = this.scene.get('UIScene');
uiScene.updateScore(100);
uiScene.scoreText.setText('Score: 100');

// ===== 方式 3：全局数据 =====
// 设置
this.registry.set('score', 100);
this.registry.set('player', { name: '玩家1', level: 5 });

// 获取
const score = this.registry.get('score');

// 监听变化
this.registry.events.on('changedata-score', (parent, value) => {
  console.log('分数变化:', value);
});
```

### 5.3 常见场景模式

```javascript
// ===== 模式 1：启动画面 → 菜单 → 游戏 → 结束 =====

// BootScene（启动画面，加载资源）
class BootScene extends Phaser.Scene {
  preload() {
    this.load.image('logo', 'assets/logo.png');
    // ... 加载所有资源
  }

  create() {
    this.scene.start('MenuScene');
  }
}

// MenuScene（菜单）
class MenuScene extends Phaser.Scene {
  create() {
    const startBtn = this.add.text(400, 300, '开始游戏');
    startBtn.setInteractive();
    startBtn.on('pointerdown', () => {
      this.scene.start('MainScene');
    });
  }
}

// MainScene（游戏）
class MainScene extends Phaser.Scene {
  gameOver() {
    this.scene.start('GameOverScene', { score: this.score });
  }
}

// GameOverScene（结束）
class GameOverScene extends Phaser.Scene {
  create(data) {
    this.add.text(400, 200, 'GAME OVER');
    this.add.text(400, 300, `分数: ${data.score}`);

    const retryBtn = this.add.text(400, 400, '重新开始');
    retryBtn.setInteractive();
    retryBtn.on('pointerdown', () => {
      this.scene.start('MainScene');
    });
  }
}

// ===== 模式 2：游戏 + UI 层并行 =====

// MainScene
create() {
  this.scene.launch('UIScene');  // UI 层覆盖在游戏上
}

update() {
  this.events.emit('updateUI', {
    hp: this.hp,
    score: this.score
  });
}

// ===== 模式 3：暂停菜单 =====

// MainScene
create() {
  this.input.keyboard.on('keydown-ESC', () => {
    this.scene.pause();
    this.scene.launch('PauseScene');
  });
}

// PauseScene
class PauseScene extends Phaser.Scene {
  create() {
    this.add.text(400, 200, '暂停');

    const resumeBtn = this.add.text(400, 300, '继续');
    resumeBtn.setInteractive();
    resumeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('MainScene');
    });

    const quitBtn = this.add.text(400, 350, '退出');
    quitBtn.setInteractive();
    quitBtn.on('pointerdown', () => {
      this.scene.stop('MainScene');
      this.scene.stop();
      this.scene.start('MenuScene');
    });
  }
}
```

---

## 6. 动画系统

### 6.1 补间动画（Tween）

```javascript
// ===== 基本用法 =====
this.tweens.add({
  targets: this.player,    // 目标对象
  x: 500,                  // 目标 x 值
  y: 300,                  // 目标 y 值
  duration: 1000,          // 持续时间（毫秒）
  ease: 'Power2'           // 缓动函数
});

// ===== 多个属性 =====
this.tweens.add({
  targets: this.player,
  x: 500,
  y: 300,
  alpha: 0,
  scale: 2,
  rotation: Math.PI,
  duration: 1000
});

// ===== 回调函数 =====
this.tweens.add({
  targets: this.player,
  x: 500,
  duration: 1000,
  onStart: () => console.log('开始'),
  onUpdate: () => console.log('更新中'),
  onComplete: () => console.log('完成')
});

// ===== 往返动画 =====
this.tweens.add({
  targets: this.player,
  y: 200,
  duration: 500,
  yoyo: true,       // 往返
  repeat: 2,        // 重复次数（-1 无限）
  hold: 100         // 到达终点后停留时间
});

// ===== 缓动函数（常用） =====
// 'Linear'      - 匀速
// 'Power2'      - 先慢后快
// 'Power2.easeOut'  - 先快后慢
// 'Power2.easeInOut' - 先慢后快再慢
// 'Bounce'      - 弹跳
// 'Elastic'     - 弹性
// 'Back'        - 回弹
// 'Sine'        - 正弦曲线

// ===== 实际应用：闪烁效果 =====
this.tweens.add({
  targets: this.player,
  alpha: 0.3,
  duration: 100,
  yoyo: true,
  repeat: 4  // 闪烁 5 次
});

// ===== 实际应用：升级放大效果 =====
levelUp() {
  this.tweens.add({
    targets: this.player,
    scale: 1.5,
    duration: 200,
    yoyo: true
  });
}

// ===== 实际应用：淡入淡出 =====
fadeIn(target) {
  target.alpha = 0;
  this.tweens.add({
    targets: target,
    alpha: 1,
    duration: 500
  });
}

fadeOut(target, callback) {
  this.tweens.add({
    targets: target,
    alpha: 0,
    duration: 500,
    onComplete: callback
  });
}
```

### 6.2 帧动画

```javascript
// ===== 加载精灵图集 =====
preload() {
  this.load.spritesheet('player', 'assets/player.png', {
    frameWidth: 32,
    frameHeight: 32
  });
}

// ===== 创建动画 =====
create() {
  // 行走动画
  this.anims.create({
    key: 'walk',
    frames: this.anims.generateFrameNumbers('player', {
      start: 0,
      end: 3
    }),
    frameRate: 10,
    repeat: -1
  });

  // 攻击动画
  this.anims.create({
    key: 'attack',
    frames: this.anims.generateFrameNumbers('player', {
      start: 4,
      end: 7
    }),
    frameRate: 15,
    repeat: 0  // 播放一次
  });

  // 创建精灵并播放
  this.player = this.add.sprite(400, 300, 'player');
  this.player.play('walk');
}

// ===== 控制动画 =====
this.player.play('walk');           // 播放
this.player.stop();                 // 停止
this.player.anims.pause();          // 暂停
this.player.anims.resume();         // 恢复
this.player.anims.restart();        // 重新开始

// 动画完成回调
this.player.on('animationcomplete', (anim) => {
  if (anim.key === 'attack') {
    this.player.play('walk');
  }
});

// 检查当前动画
if (this.player.anims.currentAnim.key === 'walk') {
  // ...
}
```

---

## 7. 音频系统

### 7.1 加载和播放

```javascript
// ===== 加载音频 =====
preload() {
  this.load.audio('bgm', 'assets/music.mp3');
  this.load.audio('shoot', 'assets/shoot.wav');
  this.load.audio('explosion', ['assets/explosion.mp3', 'assets/explosion.ogg']);
}

// ===== 播放音效 =====
create() {
  // 简单播放
  this.sound.play('shoot');

  // 带配置播放
  this.sound.play('shoot', {
    volume: 0.5,   // 音量 0-1
    loop: false,   // 是否循环
    rate: 1        // 播放速率
  });
}

// ===== 背景音乐 =====
create() {
  this.bgm = this.sound.add('bgm', {
    volume: 0.3,
    loop: true
  });
  this.bgm.play();
}

// 控制
this.bgm.pause();
this.bgm.resume();
this.bgm.stop();
this.bgm.setVolume(0.5);
```

### 7.2 音频管理

```javascript
// 全局音量
this.sound.setVolume(0.5);

// 静音
this.sound.setMute(true);
this.sound.setMute(false);

// 暂停所有
this.sound.pauseAll();
this.sound.resumeAll();

// 停止所有
this.sound.stopAll();
```

---

## 8. 常用代码模式

### 8.1 玩家移动（8方向）

```javascript
handlePlayerMovement() {
  const body = this.player.body;
  body.setVelocity(0);

  let vx = 0, vy = 0;

  if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
  if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
  if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
  if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

  // 斜向移动归一化
  if (vx !== 0 && vy !== 0) {
    vx *= 0.707;
    vy *= 0.707;
  }

  body.setVelocity(vx * this.speed, vy * this.speed);
}
```

### 8.2 敌人追踪玩家

```javascript
updateEnemies() {
  this.enemies.getChildren().forEach(enemy => {
    const angle = Phaser.Math.Angle.Between(
      enemy.x, enemy.y,
      this.player.x, this.player.y
    );

    enemy.body.setVelocity(
      Math.cos(angle) * enemy.speed,
      Math.sin(angle) * enemy.speed
    );
  });
}
```

### 8.3 自动攻击最近敌人

```javascript
handleAutoAttack(time) {
  if (time - this.lastAttackTime < this.attackCooldown) return;

  let nearest = null;
  let minDist = this.attackRange;

  this.enemies.getChildren().forEach(enemy => {
    const dist = Phaser.Math.Distance.Between(
      this.player.x, this.player.y,
      enemy.x, enemy.y
    );
    if (dist < minDist) {
      minDist = dist;
      nearest = enemy;
    }
  });

  if (nearest) {
    this.shootAt(nearest);
    this.lastAttackTime = time;
  }
}
```

### 8.4 从屏幕边缘生成敌人

```javascript
spawnEnemy() {
  const side = Phaser.Math.Between(0, 3);
  let x, y;
  const W = this.game.config.width;
  const H = this.game.config.height;
  const margin = 20;

  switch (side) {
    case 0: x = Phaser.Math.Between(0, W); y = -margin; break;     // 上
    case 1: x = W + margin; y = Phaser.Math.Between(0, H); break;  // 右
    case 2: x = Phaser.Math.Between(0, W); y = H + margin; break;  // 下
    default: x = -margin; y = Phaser.Math.Between(0, H);           // 左
  }

  const enemy = this.add.circle(x, y, 12, 0xff4444);
  this.physics.add.existing(enemy);
  this.enemies.add(enemy);

  enemy.hp = 30;
  enemy.speed = 60;
}
```

### 8.5 碰撞检测（手动）

```javascript
checkCollisions() {
  // 子弹 vs 敌人
  this.bullets.getChildren().forEach(bullet => {
    this.enemies.getChildren().forEach(enemy => {
      const dist = Phaser.Math.Distance.Between(
        bullet.x, bullet.y,
        enemy.x, enemy.y
      );

      if (dist < bullet.radius + enemy.radius) {
        enemy.hp -= bullet.damage;
        bullet.destroy();

        if (enemy.hp <= 0) {
          this.onEnemyKilled(enemy);
        }
      }
    });
  });

  // 敌人 vs 玩家
  this.enemies.getChildren().forEach(enemy => {
    const dist = Phaser.Math.Distance.Between(
      this.player.x, this.player.y,
      enemy.x, enemy.y
    );

    if (dist < this.player.radius + enemy.radius) {
      this.takeDamage(enemy.damage);
    }
  });
}
```

### 8.6 经验与升级系统

```javascript
gainExp(amount) {
  this.exp += amount;

  while (this.exp >= this.expToNext) {
    this.exp -= this.expToNext;
    this.levelUp();
  }
}

levelUp() {
  this.level++;
  this.expToNext = Math.floor(this.expToNext * 1.1);

  // 升级奖励
  this.attackDamage += 5;
  this.maxHP += 10;
  this.playerHP = Math.min(this.playerHP + 20, this.maxHP);

  // 升级特效
  this.tweens.add({
    targets: this.player,
    scale: 1.5,
    duration: 200,
    yoyo: true
  });
}
```

---

## 9. API 速查表

### 游戏对象

```javascript
// 创建
this.add.circle(x, y, radius, color)
this.add.rectangle(x, y, width, height, color)
this.add.sprite(x, y, 'key')
this.add.image(x, y, 'key')
this.add.text(x, y, 'text', style)
this.add.graphics()
this.add.group()
this.add.container(x, y)

// 通用方法
obj.setPosition(x, y)
obj.setScale(scale)
obj.setAlpha(alpha)
obj.setVisible(visible)
obj.setDepth(depth)
obj.setOrigin(x, y)
obj.destroy()
```

### 物理

```javascript
// 启用
this.physics.add.existing(obj)
this.physics.add.sprite(x, y, 'key')

// 速度
body.setVelocity(vx, vy)
body.setVelocityX(vx)
body.setVelocityY(vy)

// 边界
body.setCollideWorldBounds(true)
body.setBounce(value)

// 碰撞
this.physics.add.collider(a, b, callback)
this.physics.add.overlap(a, b, callback)

// 数学
Phaser.Math.Distance.Between(x1, y1, x2, y2)
Phaser.Math.Angle.Between(x1, y1, x2, y2)
Phaser.Math.Between(min, max)
Phaser.Math.Clamp(value, min, max)
```

### 输入

```javascript
// 键盘
this.input.keyboard.createCursorKeys()
this.input.keyboard.addKey('W')
this.input.keyboard.on('keydown-SPACE', callback)
key.isDown
Phaser.Input.Keyboard.JustDown(key)

// 鼠标
this.input.on('pointerdown', callback)
this.input.activePointer
pointer.x, pointer.y
pointer.isDown
```

### 定时器

```javascript
this.time.delayedCall(delay, callback)
this.time.addEvent({ delay, callback, loop: true })
timer.remove()
timer.paused = true/false
```

### 场景

```javascript
this.scene.launch('name')
this.scene.start('name', data)
this.scene.restart()
this.scene.pause()
this.scene.resume('name')
this.scene.stop('name')
this.scene.get('name')
this.events.emit('event', data)
this.events.on('event', callback)
```

### 动画

```javascript
// 补间
this.tweens.add({
  targets, x, y, alpha, scale,
  duration, ease, yoyo, repeat,
  onComplete
})

// 帧动画
this.anims.create({ key, frames, frameRate, repeat })
sprite.play('key')
sprite.stop()
```

---

## 10. 练习任务

### 10.1 基础练习

| 任务 | 目标 | 提示 |
|------|------|------|
| 1. 添加一种新敌人颜色 | 理解对象创建 | 在 `spawnEnemy` 中用 `Phaser.Math.Between` 随机选颜色 |
| 2. 让子弹飞行 2 秒后消失 | 理解定时器 | 在 `shootBullet` 后加 `this.time.delayedCall` |
| 3. 玩家靠近经验球时自动吸附 | 理解物理系统 | 距离小于某值时，让经验球朝玩家移动 |
| 4. 添加暂停功能（按 P 键） | 理解输入和场景 | 监听 P 键，调用 `this.scene.pause/resume` |

### 10.2 进阶练习

| 任务 | 目标 | 提示 |
|------|------|------|
| 1. 敌人被击杀时闪白 | 理解颜色和定时器 | 用 `setFillStyle(0xffffff)` + `delayedCall` |
| 2. 添加屏幕震动效果 | 理解相机 | 使用 `this.cameras.main.shake()` |
| 3. 添加技能冷却 UI | 理解 Graphics | 用 `fillRect` 绘制冷却进度 |
| 4. 实现多种子弹类型 | 理解参数化 | 让 `shootBullet` 接收子弹类型参数 |

### 10.3 完成后检验

你应该能回答：

1. 如何创建一个会追踪玩家的敌人？
2. 如何实现攻击冷却？
3. 如何让两个场景同时运行？
4. `Phaser.Math.Angle.Between` 返回什么？怎么用？
5. `this.time.delayedCall` 和 `this.time.addEvent` 有什么区别？

---

## 版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.0 | 2025-01-30 | 初始版本 |

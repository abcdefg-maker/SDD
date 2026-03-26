/**
 * 主游戏场景
 */
class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });
  }

  create() {
    // 初始化状态
    this.level = 1;
    this.exp = 0;
    this.gameTime = 0;
    this.isGameOver = false;
    this.killCount = 0;
    this.lastAttackTime = 0;
    this.lastSpawnTime = 0;
    this.isInvincible = false;

    // 从配置初始化
    this.initFromConfig();

    // 创建玩家
    this.player = this.add.circle(400, 300, CONFIG.player.size, CONFIG.player.color);
    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);

    // 创建分组
    this.enemies = this.add.group();
    this.bullets = this.add.group();
    this.expOrbs = this.add.group();

    // 键盘控制
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // 启动 UI 场景
    this.scene.launch('UIScene');

    // 生成初始敌人
    for (let i = 0; i < CONFIG.game.initialEnemyCount; i++) {
      this.spawnEnemy();
    }

    // 调试模式
    if (CONFIG.game.debug) {
      this.debugText = this.add.text(10, 10, '', {
        fontSize: '12px',
        color: '#00ff00',
        backgroundColor: '#00000080',
        padding: { x: 5, y: 5 }
      });
      this.debugText.setDepth(1000);
    }
  }

  initFromConfig() {
    this.playerSpeed = CONFIG.player.speed;
    this.playerHP = CONFIG.player.hp;
    this.maxHP = CONFIG.player.hp;
    this.attackDamage = CONFIG.attack.damage;
    this.attackRange = CONFIG.attack.range;
    this.attackCooldown = CONFIG.attack.cooldown;
    this.spawnCooldown = CONFIG.enemy.spawnCooldown;
    this.expToNext = CONFIG.exp.baseToLevelUp;
  }

  update(time, delta) {
    if (this.isGameOver) return;

    this.gameTime += delta;
    this.handlePlayerMovement();
    this.handleAutoAttack(time);
    this.handleEnemySpawn(time);
    this.updateEnemies();
    this.checkCollisions();
    this.updateUI();
    this.updateDebug();
  }

  updateDebug() {
    if (!CONFIG.game.debug || !this.debugText) return;
    this.debugText.setText([
      `FPS: ${Math.round(this.game.loop.actualFps)}`,
      `敌人: ${this.enemies.getChildren().length}/${CONFIG.game.maxEnemies}`,
      `子弹: ${this.bullets.getChildren().length}`,
      `经验球: ${this.expOrbs.getChildren().length}/${CONFIG.game.maxExpOrbs}`
    ].join('\n'));
  }

  handlePlayerMovement() {
    const body = this.player.body;
    body.setVelocity(0);

    let vx = 0, vy = 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

    if (vx !== 0 && vy !== 0) {
      vx *= 0.707;
      vy *= 0.707;
    }

    body.setVelocity(vx * this.playerSpeed, vy * this.playerSpeed);
  }

  handleAutoAttack(time) {
    if (time - this.lastAttackTime < this.attackCooldown) return;

    let nearestEnemy = null;
    let nearestDist = this.attackRange;

    this.enemies.getChildren().forEach((enemy) => {
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        enemy.x, enemy.y
      );
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestEnemy = enemy;
      }
    });

    if (nearestEnemy) {
      this.shootBullet(nearestEnemy);
      this.lastAttackTime = time;
    }
  }

  shootBullet(target) {
    const bullet = this.add.circle(
      this.player.x, this.player.y,
      CONFIG.attack.bulletSize,
      CONFIG.attack.bulletColor
    );
    this.physics.add.existing(bullet);
    this.bullets.add(bullet);
    bullet.damage = this.attackDamage;

    const angle = Phaser.Math.Angle.Between(
      this.player.x, this.player.y,
      target.x, target.y
    );

    bullet.body.setVelocity(
      Math.cos(angle) * CONFIG.attack.bulletSpeed,
      Math.sin(angle) * CONFIG.attack.bulletSpeed
    );

    this.time.delayedCall(1000, () => {
      if (bullet.active) bullet.destroy();
    });
  }

  handleEnemySpawn(time) {
    if (this.enemies.getChildren().length >= CONFIG.game.maxEnemies) return;

    const adjustedCooldown = Math.max(
      CONFIG.enemy.minSpawnCooldown,
      this.spawnCooldown - this.gameTime / CONFIG.enemy.spawnAcceleration
    );

    if (time - this.lastSpawnTime < adjustedCooldown) return;

    const spawnCount = 1 + Math.floor(this.gameTime / 30000);
    const currentCount = this.enemies.getChildren().length;
    const actualSpawn = Math.min(spawnCount, CONFIG.game.maxEnemies - currentCount);

    for (let i = 0; i < actualSpawn; i++) {
      this.spawnEnemy();
    }
    this.lastSpawnTime = time;
  }

  spawnEnemy() {
    const side = Phaser.Math.Between(0, 3);
    let x, y;
    const W = CONFIG.game.width;
    const H = CONFIG.game.height;

    switch (side) {
      case 0: x = Phaser.Math.Between(0, W); y = -20; break;
      case 1: x = W + 20; y = Phaser.Math.Between(0, H); break;
      case 2: x = Phaser.Math.Between(0, W); y = H + 20; break;
      default: x = -20; y = Phaser.Math.Between(0, H);
    }

    const enemy = this.add.circle(x, y, CONFIG.enemy.size, CONFIG.enemy.color);
    this.physics.add.existing(enemy);
    this.enemies.add(enemy);

    const minutesPassed = this.gameTime / 60000;
    const hpBonus = Math.floor(minutesPassed * CONFIG.enemy.hpGrowthPerMinute);

    enemy.hp = CONFIG.enemy.baseHP + hpBonus;
    enemy.maxHp = CONFIG.enemy.baseHP + hpBonus;
    enemy.speed = CONFIG.enemy.baseSpeed + Math.random() * CONFIG.enemy.speedVariation;
    enemy.damage = CONFIG.enemy.damage;
  }

  updateEnemies() {
    this.enemies.getChildren().forEach((enemy) => {
      const angle = Phaser.Math.Angle.Between(
        enemy.x, enemy.y,
        this.player.x, this.player.y
      );
      const speed = enemy.speed || CONFIG.enemy.baseSpeed;
      enemy.body.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
    });
  }

  checkCollisions() {
    const bulletsToDestroy = [];
    const enemiesToKill = [];
    const orbsToPickup = [];

    // 子弹 vs 敌人
    this.bullets.getChildren().forEach((bullet) => {
      if (!bullet.active) return;
      this.enemies.getChildren().forEach((enemy) => {
        if (!enemy.active || enemy.hp <= 0) return;

        const dx = Math.abs(bullet.x - enemy.x);
        const dy = Math.abs(bullet.y - enemy.y);
        const checkDist = CONFIG.enemy.size + CONFIG.attack.bulletSize;
        if (dx > checkDist || dy > checkDist) return;

        const dist = Phaser.Math.Distance.Between(bullet.x, bullet.y, enemy.x, enemy.y);
        if (dist < checkDist) {
          enemy.hp -= bullet.damage || this.attackDamage;
          bulletsToDestroy.push(bullet);
          if (enemy.hp <= 0) {
            enemiesToKill.push(enemy);
          }
        }
      });
    });

    // 敌人 vs 玩家
    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active) return;
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        enemy.x, enemy.y
      );
      if (dist < CONFIG.player.size + CONFIG.enemy.size) {
        this.takeDamage(enemy.damage || CONFIG.enemy.damage);
      }
    });

    // 玩家 vs 经验球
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

    // 统一处理
    bulletsToDestroy.forEach(b => b.active && b.destroy());
    enemiesToKill.forEach(e => e.active && this.onEnemyKilled(e));
    orbsToPickup.forEach(o => {
      if (o.active) {
        this.gainExp(o.value || CONFIG.exp.baseValue);
        o.destroy();
      }
    });
  }

  onEnemyKilled(enemy) {
    enemy.setFillStyle(0xffffff);
    this.time.delayedCall(50, () => {
      if (!enemy.active) return;

      if (this.expOrbs.getChildren().length < CONFIG.game.maxExpOrbs) {
        const orb = this.add.circle(enemy.x, enemy.y, CONFIG.exp.orbSize, CONFIG.exp.orbColor);
        this.physics.add.existing(orb);
        this.expOrbs.add(orb);
        orb.value = CONFIG.exp.baseValue + Math.floor(this.level / 3);
      }

      this.killCount++;
      enemy.destroy();
    });
  }

  takeDamage(damage) {
    if (this.isInvincible) return;

    this.playerHP -= damage;
    this.isInvincible = true;

    this.tweens.add({
      targets: this.player,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: CONFIG.invincible.flashCount - 1,
      onComplete: () => {
        if (this.player.active) this.player.setAlpha(1);
      }
    });

    this.time.delayedCall(CONFIG.invincible.duration, () => {
      this.isInvincible = false;
      if (this.player.active) {
        this.player.setAlpha(1);
        this.player.setFillStyle(CONFIG.player.color);
      }
    });

    if (this.playerHP <= 0) {
      this.gameOver();
    }
  }

  gainExp(amount) {
    this.exp += amount;
    while (this.exp >= this.expToNext) {
      this.exp -= this.expToNext;
      this.levelUp();
    }
  }

  levelUp() {
    this.level++;
    this.expToNext = Math.floor(this.expToNext * CONFIG.exp.levelUpMultiplier);
    this.attackDamage += CONFIG.levelUp.damageBonus;
    this.attackCooldown = Math.max(CONFIG.levelUp.minCooldown, this.attackCooldown - CONFIG.levelUp.cooldownReduction);
    this.maxHP += CONFIG.levelUp.maxHPBonus;
    this.playerHP = Math.min(this.playerHP + CONFIG.levelUp.healAmount, this.maxHP);
    this.playerSpeed += CONFIG.levelUp.speedBonus;

    this.player.setScale(1.5);
    this.time.delayedCall(200, () => {
      if (this.player.active) this.player.setScale(1);
    });
  }

  updateUI() {
    this.events.emit('updateUI', {
      hp: this.playerHP,
      maxHP: this.maxHP,
      level: this.level,
      exp: this.exp,
      expToNext: this.expToNext,
      time: Math.floor(this.gameTime / 1000),
      kills: this.killCount
    });
  }

  gameOver() {
    this.isGameOver = true;
    this.physics.pause();

    const text = this.add.text(400, 280, 'GAME OVER', {
      fontSize: '48px',
      color: '#ff0000',
      fontStyle: 'bold'
    });
    text.setOrigin(0.5);

    const statsText = this.add.text(400, 340,
      `存活时间: ${Math.floor(this.gameTime / 1000)}秒\n等级: ${this.level}\n击杀: ${this.killCount}`, {
      fontSize: '20px',
      color: '#ffffff',
      align: 'center'
    });
    statsText.setOrigin(0.5);

    const restartText = this.add.text(400, 420, '点击重新开始', {
      fontSize: '20px',
      color: '#ffff00'
    });
    restartText.setOrigin(0.5);

    this.input.once('pointerdown', () => {
      this.scene.restart();
      this.scene.get('UIScene').scene.restart();
    });
  }
}

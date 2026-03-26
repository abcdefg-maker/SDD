/**
 * UI 场景 - 显示血条、等级、时间等界面元素
 */
class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
  }

  create() {
    // 血量条背景
    this.add.rectangle(110, 25, 200, 20, 0x333333);

    // 血量条
    this.hpBar = this.add.graphics();
    this.updateHPBar(100, 100);

    // 血量文字
    this.hpText = this.add.text(110, 25, 'HP: 100/100', {
      fontSize: '14px',
      color: '#ffffff'
    });
    this.hpText.setOrigin(0.5);

    // 等级文字
    this.levelText = this.add.text(20, 55, 'Lv.1', {
      fontSize: '18px',
      color: '#ffdd00',
      fontStyle: 'bold'
    });

    // 经验条背景
    this.add.rectangle(110, 75, 200, 10, 0x333333);

    // 经验条
    this.expBar = this.add.graphics();
    this.updateExpBar(0, 10);

    // 时间显示
    this.timeText = this.add.text(780, 20, '00:00', {
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold'
    });
    this.timeText.setOrigin(1, 0);

    // 操作说明
    this.add.text(780, 580, 'WASD / 方向键移动  自动攻击', {
      fontSize: '12px',
      color: '#aaaaaa'
    }).setOrigin(1, 1);

    // 监听主场景事件
    const mainScene = this.scene.get('MainScene');
    mainScene.events.on('updateUI', this.onUpdateUI, this);
  }

  onUpdateUI(data) {
    this.updateHPBar(data.hp, data.maxHP);
    this.hpText.setText(`HP: ${Math.ceil(data.hp)}/${data.maxHP}`);
    this.levelText.setText(`Lv.${data.level}`);
    this.updateExpBar(data.exp, data.expToNext);

    const minutes = Math.floor(data.time / 60);
    const seconds = data.time % 60;
    this.timeText.setText(
      `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    );
  }

  updateHPBar(hp, maxHP) {
    this.hpBar.clear();
    const ratio = Math.max(0, hp / maxHP);
    const width = 196 * ratio;

    let color = 0x44ff44;
    if (ratio < 0.3) color = 0xff4444;
    else if (ratio < 0.6) color = 0xffaa00;

    this.hpBar.fillStyle(color);
    this.hpBar.fillRect(12, 17, width, 16);
  }

  updateExpBar(exp, expToNext) {
    this.expBar.clear();
    const ratio = exp / expToNext;
    const width = 196 * ratio;
    this.expBar.fillStyle(0x44aaff);
    this.expBar.fillRect(12, 71, width, 8);
  }
}

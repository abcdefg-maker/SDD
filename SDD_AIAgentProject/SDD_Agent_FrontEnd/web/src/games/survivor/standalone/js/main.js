/**
 * 游戏启动入口
 */
const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: CONFIG.game.width,
  height: CONFIG.game.height,
  backgroundColor: CONFIG.game.backgroundColor,
  parent: 'game-container',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: CONFIG.game.debug
    }
  },
  scene: [MainScene, UIScene]
});

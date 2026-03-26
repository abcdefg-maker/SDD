/**
 * 游戏数值配置
 * 调整游戏平衡性只需修改这个文件
 */
const CONFIG = {
  // 玩家配置
  player: {
    speed: 200,        // 移动速度（像素/秒）
    hp: 100,           // 初始生命值
    size: 15,          // 圆形半径
    color: 0x4488ff    // 蓝色
  },

  // 攻击配置
  attack: {
    damage: 25,        // 基础伤害
    range: 200,        // 攻击范围
    cooldown: 400,     // 冷却时间（毫秒）
    bulletSpeed: 300,  // 子弹速度
    bulletSize: 5,     // 子弹大小
    bulletColor: 0xffff00  // 黄色
  },

  // 敌人配置
  enemy: {
    baseHP: 30,
    hpGrowthPerMinute: 10,
    baseSpeed: 60,
    speedVariation: 40,
    size: 12,
    color: 0xff4444,   // 红色
    damage: 10,
    spawnCooldown: 2000,
    minSpawnCooldown: 500,
    spawnAcceleration: 100
  },

  // 经验系统
  exp: {
    baseValue: 1,
    orbSize: 6,
    orbColor: 0x00ff00,  // 绿色
    pickupRange: 30,
    baseToLevelUp: 10,
    levelUpMultiplier: 1.1
  },

  // 升级奖励
  levelUp: {
    damageBonus: 5,
    cooldownReduction: 20,
    minCooldown: 200,
    maxHPBonus: 50,
    healAmount: 100,
    speedBonus: 5
  },

  // 游戏设置
  game: {
    width: 800,
    height: 600,
    backgroundColor: 0x2d5a27,
    initialEnemyCount: 5,
    maxEnemies: 50,
    maxExpOrbs: 30,
    debug: false
  },

  // 无敌配置
  invincible: {
    duration: 1000,
    flashCount: 5
  }
};

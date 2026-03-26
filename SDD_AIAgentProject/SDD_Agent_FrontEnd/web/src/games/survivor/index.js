/**
 * ============================================================================
 * 文件：index.js
 * 作用：模块导出入口（统一对外暴露）
 * ============================================================================
 *
 * 【技术说明】
 * 这是一个"桶文件"（Barrel File），作用是把多个文件的导出集中到一个地方。
 *
 * 【类比 Python】
 * 相当于 Python 包的 __init__.py：
 *   # Python: package/__init__.py
 *   from .config import game_config
 *   from .scenes.main_scene import MainScene
 *
 * 【为什么需要这个文件】
 * 没有它：import { MainScene } from './games/survivor/scenes/MainScene';
 * 有了它：import { MainScene } from './games/survivor';  // 更简洁
 *
 * 【语法解释】
 * export { X } from './file';
 *   - 从 './file' 导入 X
 *   - 同时导出 X
 *   - 相当于：import { X } from './file'; export { X };
 */

// 导出 Phaser 引擎配置（画布大小、物理引擎等）
export { gameConfig } from './config';

// 导出主场景类（游戏核心逻辑：玩家、敌人、攻击）
export { MainScene } from './scenes/MainScene';

// 导出 UI 场景类（血条、等级、时间显示）
export { UIScene } from './scenes/UIScene';

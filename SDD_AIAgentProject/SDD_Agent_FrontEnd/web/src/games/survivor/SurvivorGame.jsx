/**
 * ============================================================================
 * 文件：SurvivorGame.jsx
 * 作用：React 组件 - 游戏的"壳"
 * ============================================================================
 *
 * 【整体理解】
 * 这个文件是 React 组件，它的作用很简单：
 *   1. 创建一个 div 容器，让 Phaser 游戏在里面运行
 *   2. 提供外层 UI（返回按钮、标题、说明文字）
 *   3. 管理游戏的生命周期（创建和销毁）
 *
 * 【类比 Python】
 * 相当于一个 GUI 窗口类：
 *   class GameWindow:
 *       def __init__(self):
 *           self.game = PhaserGame()  # 创建游戏
 *       def close(self):
 *           self.game.destroy()       # 销毁游戏
 *
 * 【文件扩展名 .jsx】
 * - .js  = 普通 JavaScript
 * - .jsx = JavaScript + JSX 语法（可以在 JS 中写 HTML）
 *
 * 【核心概念】
 * 1. React 组件 = 一个返回 HTML 的函数
 * 2. JSX = 在 JavaScript 中写 HTML 的语法糖
 * 3. Hooks = React 提供的功能函数（useEffect, useRef 等）
 */

// ============================================================================
// 导入部分
// ============================================================================

/**
 * 【import 语法】
 * import { X, Y } from 'module';  // 导入命名导出
 * import X from 'module';          // 导入默认导出
 *
 * 【类比 Python】
 * from react import useEffect, useRef
 * import phaser as Phaser
 */

// 从 React 库导入需要的 Hook 函数
// - useEffect: 处理副作用（组件挂载/卸载时执行代码）
// - useRef: 保存一个不会因重新渲染而丢失的引用
import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// 导入 Phaser 游戏引擎
import Phaser from 'phaser';

// 导入游戏配置（从 config/index.js）
import { gameConfig } from './config';

// 导入样式文件（Vite 会自动把 CSS 注入到页面）
import './SurvivorGame.css';

// ============================================================================
// 组件定义
// ============================================================================

/**
 * SurvivorGame 组件
 *
 * 【函数组件语法】
 * const 组件名 = (props) => { return JSX };
 *
 * 【参数解释】
 * { onBack } - 解构赋值，从 props 中取出 onBack
 *            - onBack 是父组件传入的回调函数，点击返回时调用
 *
 * 【类比 Python】
 * def SurvivorGame(on_back):
 *     # on_back 是回调函数
 *     return html_content
 *
 * @param {Object} props - 组件属性
 * @param {Function} props.onBack - 返回按钮点击回调
 */
export const SurvivorGame = () => {
  const navigate = useNavigate();

  // ==========================================================================
  // useRef - 保存游戏实例的引用
  // ==========================================================================
  /**
   * 【useRef 作用】
   * 保存一个可变的值，这个值在组件重新渲染时不会丢失。
   *
   * 【为什么需要】
   * React 组件每次渲染，函数内的变量都会重新创建。
   * 但我们需要保持对 Phaser 游戏实例的引用，以便后续销毁它。
   *
   * 【使用方式】
   * - 设置值：gameRef.current = xxx;
   * - 读取值：const game = gameRef.current;
   *
   * 【类比 Python】
   * self.game = None  # 类的实例属性
   */
  const gameRef = useRef(null);

  // ==========================================================================
  // useEffect - 处理组件生命周期
  // ==========================================================================
  /**
   * 【useEffect 作用】
   * 在组件挂载（显示）和卸载（移除）时执行代码。
   *
   * 【语法】
   * useEffect(() => {
   *   // 挂载时执行
   *   return () => {
   *     // 卸载时执行（清理函数）
   *   };
   * }, []);  // 空数组表示只在挂载/卸载时执行一次
   *
   * 【类比 Python】
   * class Component:
   *     def __init__(self):      # 相当于挂载
   *         self.game = Game()
   *     def __del__(self):       # 相当于卸载
   *         self.game.destroy()
   */
  useEffect(() => {

    // ------------------------------------------------------------------------
    // 组件挂载时：创建 Phaser 游戏实例
    // ------------------------------------------------------------------------
    /**
     * new Phaser.Game(config) 创建游戏实例
     *
     * 执行后会：
     * 1. 找到 id="game-container" 的 div
     * 2. 在里面创建 Canvas 画布
     * 3. 启动第一个场景（MainScene）
     * 4. 开始游戏循环
     */
    gameRef.current = new Phaser.Game(gameConfig);

    // ------------------------------------------------------------------------
    // 组件卸载时：销毁游戏（清理函数）
    // ------------------------------------------------------------------------
    /**
     * 返回的函数会在组件卸载时自动调用。
     *
     * 【为什么要销毁】
     * 1. 防止内存泄漏（Canvas、定时器、事件监听器）
     * 2. 用户返回首页时，游戏应该停止运行
     *
     * 【destroy(true) 参数】
     * true = 同时移除 Canvas 元素
     */
    return () => {
      if (gameRef.current) {
        // 销毁游戏记忆 SDK（flush 剩余事件 + 停止定时器）
        try {
          const sdk = gameRef.current.registry?.get('gameMemory');
          if (sdk) sdk.destroy();
        } catch (e) {
          // SDK 销毁失败不影响组件卸载
        }
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };

  }, []);  // 空依赖数组：只在挂载和卸载时执行

  // ==========================================================================
  // JSX 返回部分 - 组件的 HTML 结构
  // ==========================================================================
  /**
   * 【JSX 语法说明】
   *
   * 1. className 而不是 class
   *    因为 class 是 JavaScript 的保留字
   *    <div className="container">  正确
   *    <div class="container">      错误
   *
   * 2. {} 中写 JavaScript 表达式
   *    <p>{1 + 1}</p>  →  <p>2</p>
   *    <button onClick={onBack}>  →  点击时调用 onBack 函数
   *
   * 3. 单标签必须闭合
   *    <div />  或  <div></div>
   *
   * 4. 只能有一个根元素
   *    return (<div>...</div>);  正确
   *    return (<div/><div/>);    错误
   */
  return (
    // 最外层容器
    <div className="survivor-container">

      {/* ================================================================== */}
      {/* 头部：返回按钮和标题 */}
      {/* ================================================================== */}
      <div className="survivor-header">
        {/*
          按钮的 onClick 属性：
          当用户点击按钮时，调用 onBack 函数（由父组件传入）
          这会触发页面跳转回首页
        */}
        <button className="survivor-back-btn" onClick={() => navigate('/games')}>
          ← 返回首页
        </button>
        <h1 className="survivor-title">幸存者大作战</h1>
      </div>

      {/* ================================================================== */}
      {/* 游戏容器：Phaser 会在这里创建 Canvas */}
      {/* ================================================================== */}
      {/*
        【关键】id="game-container"
        这个 id 必须和 config/index.js 中的 parent: 'game-container' 对应
        Phaser 通过这个 id 找到挂载位置
      */}
      <div id="game-container" className="survivor-game-wrapper" />

      {/* ================================================================== */}
      {/* 底部说明 */}
      {/* ================================================================== */}
      <div className="survivor-instructions">
        <p>使用 WASD 或方向键移动角色</p>
        <p>自动攻击范围内的敌人</p>
        <p>收集绿色经验球升级</p>
        <p>尽可能长时间生存！</p>
      </div>

    </div>
  );
};

// ============================================================================
// 默认导出
// ============================================================================
/**
 * 【export default vs export】
 *
 * export const X = ...;     // 命名导出，导入时：import { X } from './file';
 * export default X;         // 默认导出，导入时：import X from './file';
 *
 * 一个文件可以有多个命名导出，但只能有一个默认导出。
 * 这里同时使用两种导出，提供更灵活的导入方式。
 */
export default SurvivorGame;

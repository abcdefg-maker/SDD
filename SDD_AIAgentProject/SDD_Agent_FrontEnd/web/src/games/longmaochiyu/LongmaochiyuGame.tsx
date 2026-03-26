import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AdBanner } from './AdBanner';
import advertiserConfig from './advertiserInfo.json';
import './LongmaochiyuGame.css';

export const LongmaochiyuGame: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="longmaochiyu-game">
      <div className="longmaochiyu-header">
        <button className="longmaochiyu-btn-back" onClick={() => navigate('/games')}>
          🎮 返回列表
        </button>
        <h1 className="longmaochiyu-title">🐱 龙猫吃鱼</h1>
      </div>
      {/* 用 wrapper 包裹游戏和广告，确保它们宽度一致 */}
      <div className="longmaochiyu-wrapper">
        <div className="longmaochiyu-container">
          <iframe
            src="/games/longmaochiyu/index.html"
            className="longmaochiyu-iframe"
            title="龙猫吃鱼"
            allowFullScreen
          />
        </div>
        <div className="longmaochiyu-ad">
          <AdBanner config={advertiserConfig} />
        </div>
      </div>
    </div>
  );
};

export default LongmaochiyuGame;

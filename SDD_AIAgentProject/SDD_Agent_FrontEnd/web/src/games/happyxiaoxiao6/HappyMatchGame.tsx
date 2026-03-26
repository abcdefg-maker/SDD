import React from 'react';
import { useNavigate } from 'react-router-dom';
import './HappyMatchGame.css';

export const HappyMatchGame: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="happymatch-game">
      <div className="happymatch-header">
        <button className="happymatch-btn-back" onClick={() => navigate('/games')}>
          🎮 返回列表
        </button>
        <h1 className="happymatch-title">🐟 Happy Match</h1>
      </div>
      <div className="happymatch-container">
        <iframe
          src="/games/happyxiaoxiao6/index.html"
          className="happymatch-iframe"
          title="Happy Match Game"
          allowFullScreen
        />
      </div>
    </div>
  );
};

export default HappyMatchGame;

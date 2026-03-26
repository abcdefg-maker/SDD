import React from 'react';
import { Typography } from 'antd';
import { ThunderboltOutlined, ExperimentOutlined, SmileOutlined, HeartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import './GamesPage.css';

const { Title } = Typography;

interface GameItem {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  shadowColor: string;
}

const gameList: GameItem[] = [
  {
    key: 'survivor',
    title: '幸存者大作战',
    description: '刷怪割草游戏，挑战你的生存极限！',
    icon: <ThunderboltOutlined />,
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    shadowColor: 'rgba(245, 87, 108, 0.4)',
  },
  {
    key: 'merge',
    title: '元素合成游戏',
    description: '合成相同元素，解锁更高等级！',
    icon: <ExperimentOutlined />,
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    shadowColor: 'rgba(102, 126, 234, 0.4)',
  },
  {
    key: 'happymatch',
    title: 'Happy Match',
    description: '经典消消乐，消除相同方块获得高分！',
    icon: <SmileOutlined />,
    gradient: 'linear-gradient(135deg, #48dbfb 0%, #0abde3 100%)',
    shadowColor: 'rgba(72, 219, 251, 0.4)',
  },
  {
    key: 'longmaochiyu',
    title: '龙猫吃鱼',
    description: '帮助龙猫吃掉小鱼，解开谜题通关！',
    icon: <HeartOutlined />,
    gradient: 'linear-gradient(135deg, #feca57 0%, #ff9f43 100%)',
    shadowColor: 'rgba(254, 202, 87, 0.4)',
  },
];

export const GamesPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="games-page">
      <div className="games-page-inner">
        {/* 游戏列表 */}
        <div className="games-content">
        <Title level={2} style={{ color: '#fff', marginBottom: 40, textAlign: 'center' }}>
          选择一个游戏开始
        </Title>

        <div className="games-grid">
          {gameList.map((game) => (
            <div
              key={game.key}
              className="game-card"
              style={{ background: game.gradient }}
              onClick={() => navigate(`/games/${game.key}`)}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = `0 20px 40px ${game.shadowColor}`;
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
              }}
            >
              <div className="game-icon">{game.icon}</div>
              <div className="game-title">{game.title}</div>
              <div className="game-desc">{game.description}</div>
            </div>
          ))}

          {/* 敬请期待卡片 */}
          <div className="game-card coming-soon">
            <div className="game-icon">?</div>
            <div className="game-title">更多游戏</div>
            <div className="game-desc">敬请期待...</div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export default GamesPage;

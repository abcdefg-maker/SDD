import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './MergeGame.css';

const ELEMENTS = ['💧', '🌱', '🌿', '🌳', '🌸', '🌺', '🌟', '💎', '👑'];
const GRID_SIZE = 5;
const POINTS = [10, 25, 50, 100, 200, 400, 800, 1600, 3200];

type CellValue = number | null;
type GridType = CellValue[][];

export const MergeGame: React.FC = () => {
  const navigate = useNavigate();
  const [grid, setGrid] = useState<GridType>([]);
  const [score, setScore] = useState(0);
  const [maxLevel, setMaxLevel] = useState(1);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [mergingCell, setMergingCell] = useState<{ row: number; col: number } | null>(null);
  const [spawningCell, setSpawningCell] = useState<{ row: number; col: number } | null>(null);

  // 初始化空网格
  const createEmptyGrid = useCallback((): GridType => {
    const newGrid: GridType = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      newGrid[i] = [];
      for (let j = 0; j < GRID_SIZE; j++) {
        newGrid[i][j] = null;
      }
    }
    return newGrid;
  }, []);

  // 添加随机元素
  const addRandomElement = useCallback((currentGrid: GridType): { grid: GridType; added: boolean; cell?: { row: number; col: number } } => {
    const emptyCells: { row: number; col: number }[] = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE; j++) {
        if (currentGrid[i][j] === null) {
          emptyCells.push({ row: i, col: j });
        }
      }
    }

    if (emptyCells.length === 0) {
      return { grid: currentGrid, added: false };
    }

    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const level = Math.random() < 0.7 ? 0 : (Math.random() < 0.8 ? 1 : 2);

    const newGrid = currentGrid.map(row => [...row]);
    newGrid[randomCell.row][randomCell.col] = level;

    return { grid: newGrid, added: true, cell: randomCell };
  }, []);

  // 初始化游戏
  const initGame = useCallback(() => {
    let newGrid = createEmptyGrid();
    for (let i = 0; i < 5; i++) {
      const result = addRandomElement(newGrid);
      newGrid = result.grid;
    }
    setGrid(newGrid);
    setScore(0);
    setMaxLevel(1);
    setSelectedCell(null);
    setGameOver(false);
  }, [createEmptyGrid, addRandomElement]);

  // 组件挂载时初始化
  useEffect(() => {
    initGame();
  }, [initGame]);

  // 检查是否相邻
  const isAdjacent = (r1: number, c1: number, r2: number, c2: number): boolean => {
    const dr = Math.abs(r1 - r2);
    const dc = Math.abs(c1 - c2);
    return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
  };

  // 检查游戏是否结束
  const checkGameOver = useCallback((currentGrid: GridType): boolean => {
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE; j++) {
        if (currentGrid[i][j] === null) return false;

        const neighbors = [
          [i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]
        ];

        for (const [ni, nj] of neighbors) {
          if (ni >= 0 && ni < GRID_SIZE && nj >= 0 && nj < GRID_SIZE) {
            if (currentGrid[ni][nj] === currentGrid[i][j]) {
              return false;
            }
          }
        }
      }
    }
    return true;
  }, []);

  // 处理点击
  const handleClick = useCallback((row: number, col: number) => {
    if (grid[row][col] === null) return;

    if (selectedCell === null) {
      setSelectedCell({ row, col });
    } else if (selectedCell.row === row && selectedCell.col === col) {
      setSelectedCell(null);
    } else {
      // 尝试合成
      if (isAdjacent(selectedCell.row, selectedCell.col, row, col) &&
          grid[selectedCell.row][selectedCell.col] === grid[row][col]) {
        // 合成成功
        const currentLevel = grid[selectedCell.row][selectedCell.col]!;
        const newLevel = Math.min(currentLevel + 1, ELEMENTS.length - 1);

        const newGrid = grid.map(r => [...r]);
        newGrid[selectedCell.row][selectedCell.col] = null;
        newGrid[row][col] = newLevel;

        setGrid(newGrid);
        setScore(prev => prev + POINTS[newLevel]);
        setMaxLevel(prev => Math.max(prev, newLevel + 1));
        setMergingCell({ row, col });

        // 添加新元素
        setTimeout(() => {
          setMergingCell(null);
          const result = addRandomElement(newGrid);
          if (result.added && result.cell) {
            setSpawningCell(result.cell);
            setTimeout(() => setSpawningCell(null), 300);
          }
          setGrid(result.grid);

          // 检查游戏是否结束
          if (!result.added || checkGameOver(result.grid)) {
            setGameOver(true);
          }
        }, 300);
      }
      setSelectedCell(null);
    }
  }, [grid, selectedCell, addRandomElement, checkGameOver]);

  // 手动添加元素
  const handleAddElement = useCallback(() => {
    const result = addRandomElement(grid);
    if (result.added && result.cell) {
      setSpawningCell(result.cell);
      setTimeout(() => setSpawningCell(null), 300);
    }
    setGrid(result.grid);

    if (!result.added || checkGameOver(result.grid)) {
      setGameOver(true);
    }
  }, [grid, addRandomElement, checkGameOver]);

  return (
    <div className="merge-game">
      <h1 className="merge-title">🔮 元素合成游戏</h1>

      <div className="merge-game-info">
        <div className="merge-score-box">
          <label>分数</label>
          <div className="merge-value">{score}</div>
        </div>
        <div className="merge-score-box">
          <label>最高等级</label>
          <div className="merge-value">{maxLevel}</div>
        </div>
      </div>

      <div className="merge-game-container">
        <div className="merge-grid">
          {grid.map((row, i) =>
            row.map((cell, j) => (
              <div
                key={`${i}-${j}`}
                className={`merge-cell ${
                  selectedCell?.row === i && selectedCell?.col === j ? 'selected' : ''
                } ${
                  mergingCell?.row === i && mergingCell?.col === j ? 'merging' : ''
                } ${
                  spawningCell?.row === i && spawningCell?.col === j ? 'spawn' : ''
                }`}
                style={{
                  background: cell !== null
                    ? `rgba(255, 255, 255, ${0.1 + cell * 0.05})`
                    : 'rgba(255, 255, 255, 0.1)'
                }}
                onClick={() => handleClick(i, j)}
              >
                {cell !== null ? ELEMENTS[cell] : ''}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="merge-controls">
        <button className="merge-btn merge-btn-back" onClick={() => navigate('/games')}>
          🎮 返回列表
        </button>
        <button className="merge-btn merge-btn-add" onClick={handleAddElement}>
          ➕ 添加
        </button>
        <button className="merge-btn merge-btn-restart" onClick={initGame}>
          🔄 重开
        </button>
      </div>

      <div className="merge-instructions">
        <h3>🎮 游戏说明</h3>
        <p>
          点击选择一个元素，再点击相邻的相同元素进行合成。<br />
          合成后的元素会升级变成更高级的元素！<br />
          尽可能合成更高等级的元素获取高分！
        </p>
        <div className="merge-evolution-chart">
          {ELEMENTS.map((el, idx) => (
            <div key={idx} className="merge-evolution-item">
              <span>{el}</span>
              {idx < ELEMENTS.length - 1 && '→'}
            </div>
          ))}
        </div>
      </div>

      {gameOver && (
        <div className="merge-game-over show">
          <div className="merge-game-over-content">
            <h2>游戏结束!</h2>
            <p>最终分数</p>
            <div className="merge-final-score">{score}</div>
            <button className="merge-btn merge-btn-restart" onClick={initGame}>
              🔄 再玩一次
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MergeGame;

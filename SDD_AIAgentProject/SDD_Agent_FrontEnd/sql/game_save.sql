-- 游戏存档表
-- 数据库: airvana_ai

CREATE TABLE IF NOT EXISTS game_save (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户 ID',
    game_type VARCHAR(50) NOT NULL DEFAULT 'survivor' COMMENT '游戏类型',
    save_data JSON NOT NULL COMMENT '游戏存档数据',
    score INT DEFAULT 0 COMMENT '分数',
    max_level INT DEFAULT 1 COMMENT '最高关卡',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    UNIQUE KEY unique_user_game (user_id, game_type),
    INDEX idx_user_id (user_id),
    INDEX idx_game_type (game_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='游戏存档表';

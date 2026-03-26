-- 游戏数据分析事件表
-- 数据库: airvana_ai

CREATE TABLE IF NOT EXISTS game_analytics_event (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    game_id VARCHAR(50) NOT NULL COMMENT '游戏标识',
    user_id INT COMMENT '用户 ID（可为空，未登录用户）',
    session_id VARCHAR(36) NOT NULL COMMENT '会话 ID（UUID）',
    event_type VARCHAR(50) NOT NULL COMMENT '事件类型（level_start/level_complete/level_fail/game_over 等）',
    event_data JSON COMMENT '事件附加数据',
    client_timestamp BIGINT NOT NULL COMMENT '客户端时间戳（毫秒）',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '服务端接收时间',
    INDEX idx_game_event (game_id, event_type),
    INDEX idx_session (session_id),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='游戏数据分析事件表';

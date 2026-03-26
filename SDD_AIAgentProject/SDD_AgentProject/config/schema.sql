-- AI 智能分身后台数据库表结构
-- 数据库: airvana_ai

-- 1. 分身画像表
CREATE TABLE IF NOT EXISTS `avatar_profile` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `role_id` VARCHAR(64) NOT NULL COMMENT '角色唯一标识',
  `version` VARCHAR(16) NOT NULL DEFAULT 'V1.0',

  -- L1: 基础身份
  `name` VARCHAR(64) COMMENT '姓名',
  `gender` VARCHAR(8) COMMENT '性别',
  `birthdate` DATE COMMENT '出生日期',
  `country` VARCHAR(8) COMMENT '国家',
  `address` VARCHAR(128) COMMENT '地址',
  `language` VARCHAR(64) COMMENT '语言',
  `education` VARCHAR(64) COMMENT '教育背景',
  `occupation` VARCHAR(128) COMMENT '职业',

  -- L2: 人格特质
  `big_five` JSON COMMENT '大五人格 {O/C/E/A/N: {score, desc}}',
  `schwartz_values` JSON COMMENT 'Schwartz价值观',
  `core_values` TEXT COMMENT '核心价值观',
  `interests` TEXT COMMENT '兴趣爱好',

  -- 原始输入
  `description` TEXT COMMENT '用户输入的描述',

  -- 状态
  `status` ENUM('pending','generating','completed','failed') DEFAULT 'pending',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY `uq_role_version` (`role_id`, `version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分身画像表';

-- 2. 聊天历史表
CREATE TABLE IF NOT EXISTS `avatar_chat_history` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `role_id` VARCHAR(64) NOT NULL COMMENT '角色ID',
  `session_id` VARCHAR(64) NOT NULL COMMENT '会话ID',
  `role` ENUM('user','assistant','system') NOT NULL COMMENT '消息角色',
  `content` TEXT NOT NULL COMMENT '消息内容',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY `idx_role_session` (`role_id`, `session_id`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='聊天历史表';

-- 3. 分身记忆表
CREATE TABLE IF NOT EXISTS `avatar_memory` (
  `memory_id` VARCHAR(32) PRIMARY KEY COMMENT '记忆ID',
  `role_id` VARCHAR(64) NOT NULL COMMENT '角色ID',
  `memory` VARCHAR(1024) NOT NULL COMMENT '记忆内容',
  `memory_type` VARCHAR(32) NOT NULL COMMENT '记忆类型: fact/preference/experience/reflection',
  `importance` TINYINT DEFAULT 1 COMMENT '重要性 1-5',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY `idx_role_id` (`role_id`),
  KEY `idx_memory_type` (`memory_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分身记忆表';

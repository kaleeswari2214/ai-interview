-- ============================================================================
-- AI Mock Interview Platform - MySQL Relational Database Schema
-- Compatible with MySQL 8.0+ and MariaDB / XAMPP (InnoDB, utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ai_mock_interview`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ai_mock_interview`;

-- Disable FK checks temporarily during clean table creation order
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default RBAC roles
INSERT INTO `roles` (`name`, `description`)
VALUES
  ('user', 'Standard candidate account with access to personal interviews and reports'),
  ('admin', 'Administrator account with platform analytics and user/interview management')
ON DUPLICATE KEY UPDATE
  `description` = VALUES(`description`);

-- ----------------------------------------------------------------------------
-- 2. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` INT UNSIGNED NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(180) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `avatar_url` VARCHAR(500) DEFAULT NULL,
  `job_title` VARCHAR(120) DEFAULT NULL,
  `bio` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `reset_password_token` VARCHAR(255) DEFAULT NULL,
  `reset_password_expires` DATETIME DEFAULT NULL,
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  UNIQUE KEY `uk_users_reset_token` (`reset_password_token`),
  KEY `idx_users_role_id` (`role_id`),
  KEY `idx_users_is_active` (`is_active`),
  CONSTRAINT `fk_users_role`
    FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. interviews
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `interviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `job_role` VARCHAR(100) NOT NULL,
  `experience_level` VARCHAR(50) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `difficulty` ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Intermediate',
  `total_questions` TINYINT UNSIGNED NOT NULL,
  `current_question_index` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `status` ENUM('in_progress', 'completed', 'abandoned') NOT NULL DEFAULT 'in_progress',
  `duration_seconds` INT UNSIGNED NOT NULL DEFAULT 0,
  `final_score` DECIMAL(5,2) DEFAULT NULL,
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_interviews_user_id` (`user_id`),
  KEY `idx_interviews_status` (`status`),
  KEY `idx_interviews_created_at` (`created_at`),
  KEY `idx_interviews_category` (`category`),
  CONSTRAINT `fk_interviews_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `chk_interviews_total_questions`
    CHECK (`total_questions` IN (5, 10, 15, 20)),
  CONSTRAINT `chk_interviews_final_score`
    CHECK (`final_score` IS NULL OR (`final_score` >= 0 AND `final_score` <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. interview_questions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `interview_questions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `interview_id` INT UNSIGNED NOT NULL,
  `question_number` TINYINT UNSIGNED NOT NULL,
  `question_text` TEXT NOT NULL,
  `question_type` ENUM('initial', 'follow_up') NOT NULL DEFAULT 'initial',
  `parent_question_id` INT UNSIGNED DEFAULT NULL,
  `topic_tag` VARCHAR(100) DEFAULT NULL,
  `correct_answer` LONGTEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_interview_question_number` (`interview_id`, `question_number`),
  KEY `idx_questions_interview_id` (`interview_id`),
  KEY `idx_questions_parent_id` (`parent_question_id`),
  CONSTRAINT `fk_questions_interview`
    FOREIGN KEY (`interview_id`) REFERENCES `interviews` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_questions_parent`
    FOREIGN KEY (`parent_question_id`) REFERENCES `interview_questions` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. user_answers
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_answers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `interview_id` INT UNSIGNED NOT NULL,
  `question_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `answer_text` LONGTEXT NOT NULL,
  `input_mode` ENUM('text', 'voice', 'mixed') NOT NULL DEFAULT 'text',
  `time_spent_seconds` INT UNSIGNED NOT NULL DEFAULT 0,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_answers_question_id` (`question_id`),
  KEY `idx_user_answers_interview_id` (`interview_id`),
  KEY `idx_user_answers_user_id` (`user_id`),
  CONSTRAINT `fk_answers_interview`
    FOREIGN KEY (`interview_id`) REFERENCES `interviews` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_answers_question`
    FOREIGN KEY (`question_id`) REFERENCES `interview_questions` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_answers_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. answer_evaluations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `answer_evaluations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `answer_id` INT UNSIGNED NOT NULL,
  `question_id` INT UNSIGNED NOT NULL,
  `interview_id` INT UNSIGNED NOT NULL,
  `overall_score` DECIMAL(5,2) NOT NULL,
  `technical_knowledge_score` DECIMAL(5,2) NOT NULL,
  `answer_relevance_score` DECIMAL(5,2) NOT NULL,
  `clarity_score` DECIMAL(5,2) NOT NULL,
  `correctness_feedback` TEXT NOT NULL,
  `technical_accuracy_feedback` TEXT NOT NULL,
  `communication_feedback` TEXT NOT NULL,
  `what_you_did_well` JSON NOT NULL,
  `what_you_missed` JSON NOT NULL,
  `areas_to_improve` JSON NOT NULL,
  `improved_answer` LONGTEXT NOT NULL,
  `recommended_topics` JSON NOT NULL,
  `ai_provider` VARCHAR(40) NOT NULL,
  `ai_model` VARCHAR(80) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_evaluations_answer_id` (`answer_id`),
  UNIQUE KEY `uk_evaluations_question_id` (`question_id`),
  KEY `idx_evaluations_interview_id` (`interview_id`),
  CONSTRAINT `fk_evaluations_answer`
    FOREIGN KEY (`answer_id`) REFERENCES `user_answers` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_evaluations_question`
    FOREIGN KEY (`question_id`) REFERENCES `interview_questions` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_evaluations_interview`
    FOREIGN KEY (`interview_id`) REFERENCES `interviews` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `chk_evaluations_overall`
    CHECK (`overall_score` >= 0 AND `overall_score` <= 100),
  CONSTRAINT `chk_evaluations_technical`
    CHECK (`technical_knowledge_score` >= 0 AND `technical_knowledge_score` <= 100),
  CONSTRAINT `chk_evaluations_relevance`
    CHECK (`answer_relevance_score` >= 0 AND `answer_relevance_score` <= 100),
  CONSTRAINT `chk_evaluations_clarity`
    CHECK (`clarity_score` >= 0 AND `clarity_score` <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. interview_reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `interview_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `interview_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `total_score` DECIMAL(7,2) NOT NULL,
  `max_score` DECIMAL(7,2) NOT NULL,
  `overall_percentage` DECIMAL(5,2) NOT NULL,
  `answered_count` TINYINT UNSIGNED NOT NULL,
  `strong_areas` JSON NOT NULL,
  `weak_areas` JSON NOT NULL,
  `ai_recommendations` JSON NOT NULL,
  `summary_text` TEXT NOT NULL,
  `readiness_level` ENUM('Needs Preparation', 'Developing', 'Interview Ready', 'Strong Hire Ready') NOT NULL,
  `generated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reports_interview_id` (`interview_id`),
  KEY `idx_reports_user_id` (`user_id`),
  KEY `idx_reports_readiness` (`readiness_level`),
  CONSTRAINT `fk_reports_interview`
    FOREIGN KEY (`interview_id`) REFERENCES `interviews` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_reports_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `chk_reports_percentage`
    CHECK (`overall_percentage` >= 0 AND `overall_percentage` <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- Optional Helper: Promote an existing registered user to Admin
-- UPDATE users
-- SET role_id = (SELECT id FROM roles WHERE name = 'admin' LIMIT 1)
-- WHERE email = 'admin@example.com';
-- ============================================================================

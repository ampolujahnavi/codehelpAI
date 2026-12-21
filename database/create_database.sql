-- CodeGuard AI - MySQL 8.0 Database Creation Script
-- MySQL is the sole persistent database for CodeGuard AI.

CREATE DATABASE IF NOT EXISTS `codeguard_ai`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Optional dedicated least-privilege application user (recommended for production):
-- CREATE USER IF NOT EXISTS 'codeguard_user'@'localhost' IDENTIFIED BY 'ChangeThisStrongPassword!';
-- GRANT ALL PRIVILEGES ON `codeguard_ai`.* TO 'codeguard_user'@'localhost';
-- FLUSH PRIVILEGES;

USE `codeguard_ai`;

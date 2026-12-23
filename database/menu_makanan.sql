-- =====================================================================
-- Oorder (Menu Makanan) - Database schema + seed data
-- Import this file once through phpMyAdmin (Import tab) or:
--   mysql -u root -p < database/menu_makanan.sql
--
-- Demo QR tokens (simpan untuk URL pelanggan):
--   Meja A1 -> MEJA-A1-DEMO-TOKEN-2026
--   Meja A2 -> MEJA-A2-DEMO-TOKEN-2026
-- URL pelanggan: http://localhost:3000/order?qr=MEJA-A1-DEMO-TOKEN-2026
--
-- Akun admin TIDAK dibuat lewat SQL (password di-hash Better Auth).
-- Setelah import, jalankan dari folder backend:
--   BOOTSTRAP_ADMIN_PASSWORD="PasswordKuat123!" npm run admin:create
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `oorder`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `oorder`;

-- ---------------------------------------------------------------------
-- Better Auth core tables
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user` (
  `id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `emailVerified` TINYINT(1) NOT NULL DEFAULT 0,
  `image` VARCHAR(255) NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'user',
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `session` (
  `id` VARCHAR(36) NOT NULL,
  `token` VARCHAR(255) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `expiresAt` DATETIME NOT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `ipAddress` VARCHAR(255) NULL,
  `userAgent` TEXT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_session_token` (`token`),
  KEY `idx_session_user` (`userId`),
  CONSTRAINT `fk_session_user` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `account` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `providerId` VARCHAR(255) NOT NULL,
  `accountId` VARCHAR(255) NOT NULL,
  `accessToken` TEXT NULL,
  `refreshToken` TEXT NULL,
  `idToken` TEXT NULL,
  `accessTokenExpiresAt` DATETIME NULL,
  `refreshTokenExpiresAt` DATETIME NULL,
  `scope` TEXT NULL,
  `password` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_account_provider_account` (`providerId`, `accountId`),
  KEY `idx_account_user` (`userId`),
  CONSTRAINT `fk_account_user` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `verification` (
  `id` VARCHAR(36) NOT NULL,
  `identifier` VARCHAR(255) NOT NULL,
  `value` TEXT NOT NULL,
  `expiresAt` DATETIME NOT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_verification_identifier` (`identifier`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Business tables
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `menu` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(160) NOT NULL,
  `description` TEXT NULL,
  `price` DECIMAL(12,2) NOT NULL,
  `category` ENUM('food', 'snack', 'drink') NOT NULL,
  `image_url` VARCHAR(2048) NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_menu_category` (`category`),
  KEY `idx_menu_available` (`is_available`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `dining_tables` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `table_number` VARCHAR(40) NOT NULL,
  `qr_token` CHAR(64) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dining_tables_qr_token` (`qr_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `guest_sessions` (
  `id` VARCHAR(36) NOT NULL,
  `table_id` INT NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_guest_sessions_token_hash` (`token_hash`),
  KEY `idx_guest_sessions_table` (`table_id`),
  KEY `idx_guest_sessions_expiry` (`expires_at`),
  CONSTRAINT `fk_guest_sessions_table` FOREIGN KEY (`table_id`) REFERENCES `dining_tables` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `carts` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `guest_session_id` VARCHAR(36) NOT NULL,
  `status` ENUM('active', 'checked_out') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_carts_guest_status` (`guest_session_id`, `status`),
  CONSTRAINT `fk_carts_guest` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `cart_id` INT NOT NULL,
  `menu_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_items_cart_menu` (`cart_id`, `menu_id`),
  KEY `idx_cart_items_menu` (`menu_id`),
  CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cart_items_menu` FOREIGN KEY (`menu_id`) REFERENCES `menu` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `guest_session_id` VARCHAR(36) NOT NULL,
  `status` ENUM('pending_payment', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending_payment',
  `payment_status` ENUM('unpaid', 'submitted', 'verified', 'rejected') NOT NULL DEFAULT 'unpaid',
  `total_amount` DECIMAL(12,2) NOT NULL,
  `payment_method` ENUM('transfer', 'cash') NOT NULL,
  `customer_name` VARCHAR(120) NULL,
  `notes` TEXT NULL,
  `idempotency_key` VARCHAR(128) NOT NULL,
  `tracking_token_hash` CHAR(64) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_guest_idempotency` (`guest_session_id`, `idempotency_key`),
  UNIQUE KEY `uq_orders_tracking_token` (`tracking_token_hash`),
  KEY `idx_orders_guest` (`guest_session_id`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_created_at` (`created_at`),
  CONSTRAINT `fk_orders_guest` FOREIGN KEY (`guest_session_id`) REFERENCES `guest_sessions` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `menu_id` INT NOT NULL,
  `product_name` VARCHAR(160) NOT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `quantity` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_menu` (`menu_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_menu` FOREIGN KEY (`menu_id`) REFERENCES `menu` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `method` ENUM('transfer', 'cash') NOT NULL,
  `status` ENUM('unpaid', 'submitted', 'verified', 'rejected') NOT NULL DEFAULT 'unpaid',
  `proof_path` VARCHAR(255) NULL,
  `rejection_reason` TEXT NULL,
  `verified_by` VARCHAR(36) NULL,
  `verified_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_order` (`order_id`),
  KEY `idx_payments_verified_by` (`verified_by`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_verified_by` FOREIGN KEY (`verified_by`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_status_history` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `changed_by` VARCHAR(36) NULL,
  `note` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_status_history_order` (`order_id`),
  CONSTRAINT `fk_order_status_history_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Single-row table: id is always 1.
CREATE TABLE IF NOT EXISTS `settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `theme` VARCHAR(20) NOT NULL DEFAULT 'emerald',
  `logo` LONGTEXT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Seed data
-- ---------------------------------------------------------------------
INSERT IGNORE INTO `settings` (`id`, `theme`, `logo`) VALUES (1, 'emerald', NULL);

INSERT IGNORE INTO `menu` (`id`, `name`, `description`, `price`, `category`, `image_url`, `is_available`) VALUES
  (1, 'Signature Burger', 'Beef patty juicy dengan keju cheddar, selada, dan saus rumahan.', 45000.00, 'food', '/menu/burger.png', 1),
  (2, 'Pizza Margherita', 'Pizza tipis dengan saus tomat, mozzarella, dan daun basil segar.', 78000.00, 'food', '/menu/pizza.png', 1),
  (3, 'Creamy Pasta', 'Pasta saus krim lembut dengan parmesan dan lada hitam.', 42000.00, 'food', '/menu/pasta.png', 1),
  (4, 'Grilled Salmon', 'Salmon panggang dengan saus lemon butter dan sayuran musiman.', 95000.00, 'food', '/menu/salmon.png', 1),
  (5, 'Chicken Curry', 'Ayam kampung dalam kuah kari gurih dengan nasi hangat.', 48000.00, 'food', '/menu/curry.png', 1),
  (6, 'Toast Brunch', 'Roti panggang dengan telur mata sapi, alpukat, dan tomat cherry.', 32000.00, 'snack', '/menu/toast.png', 1),
  (7, 'Es Teh Manis', 'Teh melati seduh dingin dengan gula aren.', 12000.00, 'drink', NULL, 1),
  (8, 'Kopi Susu Gula Aren', 'Espresso dengan susu segar dan gula aren.', 22000.00, 'drink', NULL, 1);

-- SHA-256 dari token QR demo:
-- MEJA-A1-DEMO-TOKEN-2026 -> 88eb6872f60aeac1d517ff2bddc21ed3a34a280f82eae74cfc23872d449654dd
-- MEJA-A2-DEMO-TOKEN-2026 -> 9d05f1a9cad83f3191f20d4f1f694657095592ddcdd9348b88838fc7f5c7af9b
INSERT IGNORE INTO `dining_tables` (`id`, `table_number`, `qr_token`, `is_active`) VALUES
  (1, 'A1', '88eb6872f60aeac1d517ff2bddc21ed3a34a280f82eae74cfc23872d449654dd', 1),
  (2, 'A2', '9d05f1a9cad83f3191f20d4f1f694657095592ddcdd9348b88838fc7f5c7af9b', 1);

-- ============================================================================
-- RAILWAY FRESH SCHEMA (DỮ LIỆU SẠCH TỪ ĐẦU)
-- Chạy trực tiếp trên database `railway` mặc định của Railway MySQL.
-- Bao gồm: 15 bảng lõi + 1 tài khoản Admin (admin / 123456) + bảng quy tắc ca/giá cơ bản.
-- 7 bảng mở rộng (events, pitch_links, membership_tiers, payment_settings,
-- venue_settings, match_posts, match_participants) sẽ tự động được Backend tạo khi khởi chạy.
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET FOREIGN_KEY_CHECKS = 0;
START TRANSACTION;
SET time_zone = "+00:00";
SET NAMES utf8mb4;

-- 1. Bảng khách hàng (trống)
DROP TABLE IF EXISTS `customers`;
CREATE TABLE `customers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `phone` varchar(15) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `avatar_url` longtext DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng quản trị viên và nhân viên (chỉ tạo sẵn 1 tài khoản admin / 123456)
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `role` enum('admin','staff') NOT NULL DEFAULT 'staff',
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `shift_assigned` varchar(255) DEFAULT 'Vắng mặt / Nghỉ',
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `users` (`username`, `password`, `full_name`, `role`, `is_active`, `shift_assigned`) VALUES
('admin', '$2a$10$uGa9B4LsTfHS2NHi6IK62e46jhUPxKCgLQyA.PJ/8fivqyHzsliiK', 'Chủ Sân Quản Lý', 'admin', 1, 'Ca Sáng (05:00 - 11:00)');

-- 3. Bảng sân bóng (trống)
DROP TABLE IF EXISTS `pitches`;
CREATE TABLE `pitches` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `type` varchar(20) NOT NULL,
  `price_default` decimal(10,0) NOT NULL,
  `status` varchar(20) DEFAULT 'active',
  `avatar_url` longtext DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng thư viện ảnh sân (trống)
DROP TABLE IF EXISTS `pitch_images`;
CREATE TABLE `pitch_images` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pitch_id` int(11) NOT NULL,
  `image_url` longtext NOT NULL,
  `caption` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `pitch_id` (`pitch_id`),
  CONSTRAINT `pitch_images_ibfk_1` FOREIGN KEY (`pitch_id`) REFERENCES `pitches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng khuyến mãi (trống)
DROP TABLE IF EXISTS `promotions`;
CREATE TABLE `promotions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(150) NOT NULL,
  `code` varchar(50) DEFAULT NULL,
  `discount_type` enum('percentage','fixed_amount') NOT NULL DEFAULT 'percentage',
  `discount_value` decimal(10,0) NOT NULL,
  `min_order_amount` decimal(10,0) DEFAULT 0,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng đơn đặt sân (trống)
DROP TABLE IF EXISTS `bookings`;
CREATE TABLE `bookings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `customer_id` int(11) DEFAULT NULL,
  `pitch_id` int(11) NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `booking_date` date NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `customer_phone` varchar(15) NOT NULL,
  `total_price` decimal(10,0) NOT NULL,
  `promotion_id` int(11) DEFAULT NULL,
  `discount_amount` decimal(10,0) DEFAULT 0,
  `status` enum('pending','confirmed','checked_in','completed','cancelled') DEFAULT 'pending',
  `payment_status` enum('unpaid','deposited','paid') DEFAULT 'unpaid',
  `created_by_user_id` int(11) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `customer_id` (`customer_id`),
  KEY `pitch_id` (`pitch_id`),
  KEY `promotion_id` (`promotion_id`),
  KEY `created_by_user_id` (`created_by_user_id`),
  KEY `idx_booking_date_status` (`booking_date`, `status`),
  KEY `idx_pitch_date_status` (`pitch_id`, `booking_date`, `status`, `start_time`, `end_time`),
  CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`pitch_id`) REFERENCES `pitches` (`id`) ON DELETE CASCADE,
  CONSTRAINT `bookings_ibfk_3` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `bookings_ibfk_4` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng dịch vụ tiện ích (trống)
DROP TABLE IF EXISTS `services`;
CREATE TABLE `services` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `category` varchar(50) DEFAULT 'drink',
  `price` decimal(10,0) NOT NULL,
  `unit` varchar(20) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Bảng chi tiết dịch vụ theo đơn (trống)
DROP TABLE IF EXISTS `booking_services`;
CREATE TABLE `booking_services` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `booking_id` int(11) NOT NULL,
  `service_id` int(11) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `unit_price` decimal(10,0) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `booking_id` (`booking_id`),
  KEY `service_id` (`service_id`),
  CONSTRAINT `booking_services_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_services_ibfk_2` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Bảng tìm đối cơ bản (trống)
DROP TABLE IF EXISTS `match_requests`;
CREATE TABLE `match_requests` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `booking_id` int(11) NOT NULL,
  `host_name` varchar(100) NOT NULL,
  `host_phone` varchar(15) NOT NULL,
  `skill_level` varchar(50) DEFAULT 'Giao lưu vui vẻ',
  `split_cost` enum('50-50','thua_tra_het','host_bao') DEFAULT '50-50',
  `description` text DEFAULT NULL,
  `status` enum('open','matched','cancelled') DEFAULT 'open',
  `challenger_name` varchar(100) DEFAULT NULL,
  `challenger_phone` varchar(15) DEFAULT NULL,
  `matched_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  CONSTRAINT `match_requests_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Bảng thông báo (trống)
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `recipient_type` enum('customer','admin_staff') NOT NULL,
  `phone_number` varchar(15) DEFAULT NULL,
  `title` varchar(150) NOT NULL,
  `message` text NOT NULL,
  `type` varchar(50) NOT NULL,
  `reference_id` int(11) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Bảng đánh giá theo đơn (trống)
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE `reviews` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `booking_id` int(11) NOT NULL,
  `pitch_id` int(11) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `customer_phone` varchar(15) NOT NULL,
  `rating` tinyint(4) NOT NULL CHECK (`rating` >= 1 and `rating` <= 5),
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  KEY `pitch_id` (`pitch_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`pitch_id`) REFERENCES `pitches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Bảng đánh giá sân công khai (trống)
DROP TABLE IF EXISTS `pitch_reviews`;
CREATE TABLE `pitch_reviews` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pitch_id` int(11) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `customer_phone` varchar(20) DEFAULT NULL,
  `rating` int(11) NOT NULL DEFAULT 5,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `pitch_id` (`pitch_id`),
  CONSTRAINT `pitch_reviews_ibfk_1` FOREIGN KEY (`pitch_id`) REFERENCES `pitches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Bảng quy tắc khung giờ chuẩn (dữ liệu cấu hình hệ thống)
DROP TABLE IF EXISTS `time_slots`;
CREATE TABLE `time_slots` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `price_multiplier` decimal(3,2) DEFAULT 1.00,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `time_slots` (`start_time`, `end_time`, `price_multiplier`) VALUES
('06:00:00', '07:30:00', 1.00),
('07:30:00', '09:00:00', 1.00),
('16:00:00', '17:30:00', 1.20),
('17:30:00', '19:00:00', 1.40),
('19:00:00', '20:30:00', 1.40),
('20:30:00', '22:00:00', 1.20);

-- 14. Bảng quy tắc ca thi đấu và hệ số giá (Admin có thể chỉnh lại trong Dashboard)
DROP TABLE IF EXISTS `time_slot_rules`;
CREATE TABLE `time_slot_rules` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `shift_name` varchar(50) NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `price_multiplier` decimal(3,2) DEFAULT 1.00,
  `weekend_multiplier` decimal(3,2) DEFAULT 1.20,
  `note` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `time_slot_rules` (`shift_name`, `start_time`, `end_time`, `price_multiplier`, `weekend_multiplier`, `note`) VALUES
('Ca Sáng', '05:00:00', '11:00:00', 1.00, 1.50, 'Mát mẻ, thích hợp HSSV và người lớn tuổi'),
('Ca Chiều', '14:00:00', '18:00:00', 1.50, 2.00, 'Thời tiết mát dần từ 16h'),
('Ca Tối (Giờ Vàng)', '18:00:00', '22:00:00', 2.20, 2.70, 'Khung giờ cao điểm nhất trong ngày'),
('Ca Đêm Muộn', '22:00:00', '23:00:00', 1.50, 1.70, 'Dành cho các kèo đấu muộn');

-- 15. Bảng quy tắc giá theo loại sân & khung giờ (Admin có thể chỉnh lại sau)
DROP TABLE IF EXISTS `pricing_rules`;
CREATE TABLE `pricing_rules` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `day_type` enum('weekday','weekend') NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `pitch_type` varchar(50) NOT NULL,
  `hourly_rate` decimal(10,0) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `pricing_rules` (`day_type`, `start_time`, `end_time`, `pitch_type`, `hourly_rate`) VALUES
('weekday', '05:30:00', '16:30:00', 'Sân 5', 150000),
('weekday', '05:30:00', '16:30:00', 'Sân 6', 200000),
('weekday', '05:30:00', '16:30:00', 'Sân 7', 220000),
('weekday', '05:30:00', '16:30:00', 'Sân 11', 1100000),
('weekday', '16:30:00', '17:30:00', 'Sân 5', 270000),
('weekday', '16:30:00', '17:30:00', 'Sân 6', 300000),
('weekday', '16:30:00', '17:30:00', 'Sân 7', 320000),
('weekday', '16:30:00', '17:30:00', 'Sân 11', 1500000),
('weekday', '17:30:00', '19:30:00', 'Sân 5', 350000),
('weekday', '17:30:00', '19:30:00', 'Sân 6', 370000),
('weekday', '17:30:00', '19:30:00', 'Sân 7', 400000),
('weekday', '17:30:00', '19:30:00', 'Sân 11', 1500000),
('weekday', '19:30:00', '20:30:00', 'Sân 5', 270000),
('weekday', '19:30:00', '20:30:00', 'Sân 6', 370000),
('weekday', '19:30:00', '20:30:00', 'Sân 7', 320000),
('weekday', '19:30:00', '20:30:00', 'Sân 11', 1500000),
('weekday', '20:30:00', '22:30:00', 'Sân 5', 270000),
('weekday', '20:30:00', '22:30:00', 'Sân 6', 300000),
('weekday', '20:30:00', '22:30:00', 'Sân 7', 320000),
('weekday', '20:30:00', '22:30:00', 'Sân 11', 1100000),
('weekend', '05:30:00', '16:30:00', 'Sân 5', 200000),
('weekend', '05:30:00', '16:30:00', 'Sân 6', 240000),
('weekend', '05:30:00', '16:30:00', 'Sân 7', 250000),
('weekend', '05:30:00', '16:30:00', 'Sân 11', 1300000),
('weekend', '16:30:00', '17:30:00', 'Sân 5', 270000),
('weekend', '16:30:00', '17:30:00', 'Sân 6', 370000),
('weekend', '16:30:00', '17:30:00', 'Sân 7', 400000),
('weekend', '16:30:00', '17:30:00', 'Sân 11', 1600000),
('weekend', '17:30:00', '19:30:00', 'Sân 5', 350000),
('weekend', '17:30:00', '19:30:00', 'Sân 6', 370000),
('weekend', '17:30:00', '19:30:00', 'Sân 7', 400000),
('weekend', '17:30:00', '19:30:00', 'Sân 11', 1600000),
('weekend', '19:30:00', '20:30:00', 'Sân 5', 270000),
('weekend', '19:30:00', '20:30:00', 'Sân 6', 300000),
('weekend', '19:30:00', '20:30:00', 'Sân 7', 320000),
('weekend', '19:30:00', '20:30:00', 'Sân 11', 1600000),
('weekend', '20:30:00', '22:30:00', 'Sân 5', 270000),
('weekend', '20:30:00', '22:30:00', 'Sân 6', 300000),
('weekend', '20:30:00', '22:30:00', 'Sân 7', 320000),
('weekend', '20:30:00', '22:30:00', 'Sân 11', 1300000);

SET FOREIGN_KEY_CHECKS = 1;
COMMIT;

-- AURA Salon Management System - MySQL Production Schema
-- Timezone: Asia/Kolkata (IST)

CREATE DATABASE IF NOT EXISTS `aura_salon_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `aura_salon_db`;

-- Customers / Clientele Table
CREATE TABLE IF NOT EXISTS `customers` (
    `id` VARCHAR(50) PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `tier` VARCHAR(50) DEFAULT 'Member',
    `total_spent` DECIMAL(10,2) DEFAULT 0.00,
    `visits_count` INT DEFAULT 1,
    `notes` TEXT,
    `created_at` VARCHAR(50),
    `last_visit` VARCHAR(50)
) ENGINE=InnoDB;

-- Appointments / Bookings Table
CREATE TABLE IF NOT EXISTS `appointments` (
    `id` VARCHAR(50) PRIMARY KEY,
    `booking_ref` VARCHAR(100) NOT NULL,
    `customer_id` VARCHAR(50),
    `customer_name` VARCHAR(150) NOT NULL,
    `customer_phone` VARCHAR(20) NOT NULL,
    `customer_email` VARCHAR(100),
    `service_name` TEXT,
    `service_price` DECIMAL(10,2),
    `service_duration` INT,
    `staff_id` VARCHAR(50),
    `staff_name` VARCHAR(100),
    `date` VARCHAR(20),
    `start_time` VARCHAR(20),
    `end_time` VARCHAR(20),
    `status` VARCHAR(50) DEFAULT 'confirmed',
    `payment_status` VARCHAR(50) DEFAULT 'pending',
    `notes` TEXT,
    `source` VARCHAR(50) DEFAULT 'qr_self_service',
    `created_at` VARCHAR(50)
) ENGINE=InnoDB;

-- Staff Table
CREATE TABLE IF NOT EXISTS `staff` (
    `id` VARCHAR(50) PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `role` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `is_active` BOOLEAN DEFAULT TRUE,
    `rating` DECIMAL(3,2) DEFAULT 4.90,
    `shift_start` VARCHAR(10) DEFAULT '10:00',
    `shift_end` VARCHAR(10) DEFAULT '19:00',
    `lunch_start` VARCHAR(10) DEFAULT '13:00',
    `lunch_end` VARCHAR(10) DEFAULT '14:00',
    `weekly_off` VARCHAR(20) DEFAULT 'Sunday',
    `salary_type` VARCHAR(20) DEFAULT 'Monthly Fixed',
    `base_salary` DECIMAL(10,2) DEFAULT 30000.00,
    `station_number` VARCHAR(50) DEFAULT 'Station 1'
) ENGINE=InnoDB;

-- Registered Staff Biometric Face Templates
CREATE TABLE IF NOT EXISTS `face_templates` (
    `staff_id` VARCHAR(50) PRIMARY KEY,
    `staff_name` VARCHAR(150),
    `embedding_json` LONGTEXT,
    `embeddings_json` LONGTEXT,
    `photo` LONGTEXT,
    `angles_count` INT DEFAULT 1,
    `model_version` VARCHAR(80),
    `registration_status` VARCHAR(30) DEFAULT 'ACTIVE',
    `registered_at` VARCHAR(50)
) ENGINE=InnoDB;

-- Staff Attendance Records
CREATE TABLE IF NOT EXISTS `attendance_records` (
    `attendance_id` VARCHAR(100) PRIMARY KEY,
    `staff_id` VARCHAR(50) NOT NULL,
    `staff_name` VARCHAR(150),
    `date` VARCHAR(20) NOT NULL,
    `shift_id` VARCHAR(50),
    `status` VARCHAR(50),
    `check_in` VARCHAR(20),
    `check_out` VARCHAR(20),
    `total_working_hours` VARCHAR(20),
    `face_verified` TINYINT(1) DEFAULT 1,
    `liveness_verified` TINYINT(1) DEFAULT 1,
    `similarity_score` DECIMAL(5,2),
    `face_recognition_result` VARCHAR(100),
    `latitude` DECIMAL(10,6),
    `longitude` DECIMAL(10,6),
    `accuracy` DECIMAL(10,2),
    `salon_distance` DECIMAL(10,2),
    `notes` TEXT,
    `updated_at` VARCHAR(50)
) ENGINE=InnoDB;

-- Staff Attendance Audit Logs
CREATE TABLE IF NOT EXISTS `attendance_logs` (
    `id` VARCHAR(100) PRIMARY KEY,
    `attendance_id` VARCHAR(100),
    `staff_id` VARCHAR(50) NOT NULL,
    `staff_name` VARCHAR(150),
    `date` VARCHAR(20),
    `shift_id` VARCHAR(50),
    `action_type` VARCHAR(20),
    `time` VARCHAR(20),
    `status` VARCHAR(50),
    `face_recognition_result` VARCHAR(100),
    `salon_distance` DECIMAL(10,2),
    `latitude` DECIMAL(10,6),
    `longitude` DECIMAL(10,6),
    `similarity_score` DECIMAL(5,2),
    `timestamp` VARCHAR(50)
) ENGINE=InnoDB;

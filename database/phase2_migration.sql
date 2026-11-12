-- Phase 2 Database Migrations: Safe and Additive
-- Preserves all existing tables, foreign keys, and rows

USE ticket_booking;

-- 1. Add 'role' column to USER table if not present
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = 'ticket_booking' 
  AND TABLE_NAME = 'user' 
  AND COLUMN_NAME = 'role';

SET @stmt = IF(@col_exists = 0, "ALTER TABLE user ADD COLUMN role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer';", "SELECT 1;");
PREPARE alter_user_role FROM @stmt;
EXECUTE alter_user_role;
DEALLOCATE PREPARE alter_user_role;

-- 2. Add gateway columns to PAYMENT table if not present
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = 'ticket_booking' 
  AND TABLE_NAME = 'payment' 
  AND COLUMN_NAME = 'razorpay_order_id';

SET @stmt = IF(@col_exists = 0, "ALTER TABLE payment ADD COLUMN razorpay_order_id VARCHAR(100) NULL, ADD COLUMN razorpay_payment_id VARCHAR(100) NULL, ADD COLUMN razorpay_signature VARCHAR(255) NULL;", "SELECT 1;");
PREPARE alter_payment_gateway FROM @stmt;
EXECUTE alter_payment_gateway;
DEALLOCATE PREPARE alter_payment_gateway;

-- 3. Bootstrap Admin Account (admin@tickethub.com / Admin123!)
INSERT INTO user (name, email, password_hash, phone, role)
VALUES ('System Administrator', 'admin@tickethub.com', '$2a$10$36IK7O.IPW8j6vUFX45YSuQ0mVcypUiu8vphf5tpeGILneO5VoyFW', '9999999999', 'admin')
ON DUPLICATE KEY UPDATE role = 'admin', name = 'System Administrator', password_hash = '$2a$10$36IK7O.IPW8j6vUFX45YSuQ0mVcypUiu8vphf5tpeGILneO5VoyFW';

-- 4. Generate Realistic 7x8 (56 seats) Grid for Events to match Screen 4 in Design Mockup
-- Rows A, B: VIP
-- Rows C, D: PREMIUM
-- Rows E, F, G: REGULAR

-- Procedure to generate seats for an event if not already populated
DROP PROCEDURE IF EXISTS GenerateEventSeats;
DELIMITER //
CREATE PROCEDURE GenerateEventSeats(IN p_event_id INT, IN p_vip_price DECIMAL(10,2), IN p_prem_price DECIMAL(10,2), IN p_reg_price DECIMAL(10,2))
BEGIN
    DECLARE v_row CHAR(1);
    DECLARE v_col INT;
    DECLARE v_seat_num VARCHAR(10);
    DECLARE v_type VARCHAR(20);
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_row_idx INT;
    
    SET v_row_idx = 1;
    WHILE v_row_idx <= 7 DO
        CASE v_row_idx
            WHEN 1 THEN SET v_row = 'A', v_type = 'VIP', v_price = p_vip_price;
            WHEN 2 THEN SET v_row = 'B', v_type = 'VIP', v_price = p_vip_price;
            WHEN 3 THEN SET v_row = 'C', v_type = 'PREMIUM', v_price = p_prem_price;
            WHEN 4 THEN SET v_row = 'D', v_type = 'PREMIUM', v_price = p_prem_price;
            WHEN 5 THEN SET v_row = 'E', v_type = 'REGULAR', v_price = p_reg_price;
            WHEN 6 THEN SET v_row = 'F', v_type = 'REGULAR', v_price = p_reg_price;
            WHEN 7 THEN SET v_row = 'G', v_type = 'REGULAR', v_price = p_reg_price;
        END CASE;
        
        SET v_col = 1;
        WHILE v_col <= 8 DO
            SET v_seat_num = CONCAT(v_row, v_col);
            INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status)
            VALUES (p_event_id, v_seat_num, v_type, v_price, 'AVAILABLE');
            SET v_col = v_col + 1;
        END WHILE;
        
        SET v_row_idx = v_row_idx + 1;
    END WHILE;
END //
DELIMITER ;

-- Call for event 1 (Live Music Concert 2027)
CALL GenerateEventSeats(1, 1500.00, 998.00, 499.00);

-- Call for event 2 (College Fest - TechUtsav)
CALL GenerateEventSeats(2, 500.00, 350.00, 200.00);

-- Call for event 3 (Kalki 2898 AD)
CALL GenerateEventSeats(3, 350.00, 250.00, 150.00);

-- Call for event 4 (Cricket - India vs Australia)
CALL GenerateEventSeats(4, 3500.00, 1800.00, 800.00);

-- Call for event 5, 6, 7, 8
CALL GenerateEventSeats(5, 3000.00, 1800.00, 1200.00);
CALL GenerateEventSeats(6, 650.00, 450.00, 280.00);
CALL GenerateEventSeats(7, 400.00, 250.00, 150.00);
CALL GenerateEventSeats(8, 1200.00, 600.00, 300.00);

-- Clean up helper procedure
DROP PROCEDURE IF EXISTS GenerateEventSeats;

-- ============================================================================
-- DATABASE SCHEMA: TICKET BOOKING SYSTEM
-- Standard: Chen Notation Relational Mapping (3NF Normalized)
-- Purpose: Academic DBMS Project & University Viva Submission
-- Supported Databases: PostgreSQL / MySQL 8.0+
-- ============================================================================

-- Drop tables in reverse foreign-key order
DROP TABLE IF EXISTS TICKET CASCADE;
DROP TABLE IF EXISTS PAYMENT CASCADE;
DROP TABLE IF EXISTS BOOKING_SEATS CASCADE;
DROP TABLE IF EXISTS BOOKING CASCADE;
DROP TABLE IF EXISTS RESERVATION_SEATS CASCADE;
DROP TABLE IF EXISTS RESERVATION CASCADE;
DROP TABLE IF EXISTS EVENT_SEAT CASCADE;
DROP TABLE IF EXISTS EVENT CASCADE;
DROP TABLE IF EXISTS VENUE CASCADE;
DROP TABLE IF EXISTS "USER" CASCADE;

-- ----------------------------------------------------------------------------
-- 1. USER ENTITY
-- Represents registered platform customers (Concerts, College Events, Movies)
-- ----------------------------------------------------------------------------
CREATE TABLE "USER" (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. VENUE ENTITY
-- Physical or institutional location where events are hosted
-- ----------------------------------------------------------------------------
CREATE TABLE VENUE (
    venue_id SERIAL PRIMARY KEY,
    venue_name VARCHAR(150) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0)
);

-- ----------------------------------------------------------------------------
-- 3. EVENT ENTITY
-- Performance, concert, college cultural fest, or movie screening
-- ----------------------------------------------------------------------------
CREATE TABLE EVENT (
    event_id SERIAL PRIMARY KEY,
    venue_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('CONCERT', 'COLLEGE_EVENT', 'MOVIE')),
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT fk_event_venue FOREIGN KEY (venue_id) REFERENCES VENUE(venue_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 4. EVENT_SEAT ENTITY
-- Specific physical/virtual seats allocated for a specific event
-- ----------------------------------------------------------------------------
CREATE TABLE EVENT_SEAT (
    event_seat_id SERIAL PRIMARY KEY,
    event_id INT NOT NULL,
    seat_number VARCHAR(20) NOT NULL,
    seat_type VARCHAR(50) NOT NULL CHECK (seat_type IN ('VIP', 'PREMIUM', 'STANDARD', 'BALCONY')),
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'BOOKED', 'BLOCKED')),
    CONSTRAINT fk_seat_event FOREIGN KEY (event_id) REFERENCES EVENT(event_id) ON DELETE CASCADE,
    CONSTRAINT uq_event_seat_num UNIQUE (event_id, seat_number)
);

-- ----------------------------------------------------------------------------
-- 5. RESERVATION ENTITY
-- Holds temporary 5-minute locks before payment completion
-- IMPORTANT ACADEMIC RULE: Links USER and EVENT. No direct USER-BOOKING relation.
-- ----------------------------------------------------------------------------
CREATE TABLE RESERVATION (
    reservation_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    event_id INT NOT NULL,
    reserved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONVERTED', 'EXPIRED', 'CANCELLED')),
    CONSTRAINT fk_reservation_user FOREIGN KEY (user_id) REFERENCES "USER"(user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reservation_event FOREIGN KEY (event_id) REFERENCES EVENT(event_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 6. RESERVATION_SEATS ENTITY (Bridge / Composite Key Entity)
-- Composite Primary Key: (reservation_id, event_seat_id)
-- ----------------------------------------------------------------------------
CREATE TABLE RESERVATION_SEATS (
    reservation_id INT NOT NULL,
    event_seat_id INT NOT NULL,
    PRIMARY KEY (reservation_id, event_seat_id),
    CONSTRAINT fk_res_seats_reservation FOREIGN KEY (reservation_id) REFERENCES RESERVATION(reservation_id) ON DELETE CASCADE,
    CONSTRAINT fk_res_seats_seat FOREIGN KEY (event_seat_id) REFERENCES EVENT_SEAT(event_seat_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 7. BOOKING ENTITY
-- Permanent confirmed booking created ONLY upon successful reservation conversion.
-- Enforces 1:0..1 cardinality: reservation_id is UNIQUE.
-- User identity is inherited strictly via RESERVATION(user_id).
-- ----------------------------------------------------------------------------
CREATE TABLE BOOKING (
    booking_id SERIAL PRIMARY KEY,
    reservation_id INT UNIQUE NOT NULL,
    booking_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED', 'REFUNDED')),
    CONSTRAINT fk_booking_reservation FOREIGN KEY (reservation_id) REFERENCES RESERVATION(reservation_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 8. BOOKING_SEATS ENTITY (Bridge / Composite Key Entity)
-- Composite Primary Key: (booking_id, event_seat_id)
-- Stores historical immutable seat price at the moment of confirmed booking.
-- ----------------------------------------------------------------------------
CREATE TABLE BOOKING_SEATS (
    booking_id INT NOT NULL,
    event_seat_id INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    PRIMARY KEY (booking_id, event_seat_id),
    CONSTRAINT fk_book_seats_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_book_seats_seat FOREIGN KEY (event_seat_id) REFERENCES EVENT_SEAT(event_seat_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 9. PAYMENT ENTITY
-- Supports multiple payment attempts (1:M) per booking (e.g. retry on gateway timeout).
-- ----------------------------------------------------------------------------
CREATE TABLE PAYMENT (
    payment_id SERIAL PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING', 'WALLET')),
    payment_status VARCHAR(30) NOT NULL CHECK (payment_status IN ('SUCCESS', 'FAILED', 'PENDING', 'REFUNDED')),
    transaction_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 10. TICKET ENTITY
-- Individual entry passes issued upon confirmation.
-- 1 Ticket corresponds to exactly 1 Booked Seat (enforced via UNIQUE constraint).
-- ----------------------------------------------------------------------------
CREATE TABLE TICKET (
    ticket_id SERIAL PRIMARY KEY,
    booking_id INT NOT NULL,
    event_seat_id INT NOT NULL,
    qr_code VARCHAR(255) UNIQUE NOT NULL,
    issue_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ticket_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE' CHECK (ticket_status IN ('ACTIVE', 'USED', 'CANCELLED', 'EXPIRED')),
    CONSTRAINT fk_ticket_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_ticket_seat FOREIGN KEY (event_seat_id) REFERENCES EVENT_SEAT(event_seat_id) ON DELETE RESTRICT,
    CONSTRAINT uq_booking_seat_ticket UNIQUE (booking_id, event_seat_id)
);

-- ----------------------------------------------------------------------------
-- PERFORMANCE INDEXES (Essential for high-concurrency seat locking)
-- ----------------------------------------------------------------------------
CREATE INDEX idx_reservation_expires ON RESERVATION(expires_at, status);
CREATE INDEX idx_event_seat_status ON EVENT_SEAT(event_id, status);
CREATE INDEX idx_booking_reservation ON BOOKING(reservation_id);
CREATE INDEX idx_payment_booking ON PAYMENT(booking_id, payment_status);
CREATE INDEX idx_ticket_qr ON TICKET(qr_code);

-- ----------------------------------------------------------------------------
-- SAMPLE TRANSACTION DEMO: 5-Minute Seat Hold to Confirmation Workflow
-- ----------------------------------------------------------------------------
-- Step 1: User creates 5-minute temporary reservation for seats 101, 102
-- INSERT INTO RESERVATION (user_id, event_id, reserved_at, expires_at, status)
-- VALUES (1, 10, NOW(), NOW() + INTERVAL '5 MINUTE', 'PENDING');
-- Step 2: Lock seat status
-- UPDATE EVENT_SEAT SET status = 'RESERVED' WHERE event_seat_id IN (101, 102);
-- Step 3: Insert composite reservation seats
-- INSERT INTO RESERVATION_SEATS VALUES (1, 101), (1, 102);
-- Step 4: After payment succeeds, create Booking
-- INSERT INTO BOOKING (reservation_id, total_amount, status) VALUES (1, 2500.00, 'CONFIRMED');
-- Step 5: Update RESERVATION status to 'CONVERTED' and EVENT_SEAT status to 'BOOKED'

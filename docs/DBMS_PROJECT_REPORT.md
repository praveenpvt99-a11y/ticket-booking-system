# TicketHub — Comprehensive DBMS Academic Project Report
## Enterprise Full-Stack Ticket Booking System

**Academic Course:** Database Management Systems (DBMS) Laboratory & Theory  
**Architecture:** 3-Tier Enterprise Web Application (Client–Server–Database)  
**Database Engine:** MySQL 8.0+ (InnoDB Storage Engine)  
**Backend Framework:** Node.js / Express.js REST API  
**Frontend Framework:** React 18 / Vite / Tailwind CSS  
**Date:** November 2026  

---

# TABLE OF CONTENTS
1. [Project Overview & Requirements Analysis](#1-project-overview--requirements-analysis)
2. [Conceptual Database Design (Peter Chen ER Model)](#2-conceptual-database-design-peter-chen-er-model)
3. [Relational Schema & Complete Data Dictionary](#3-relational-schema--complete-data-dictionary)
4. [Database Normalization Analysis (1NF to 3NF / BCNF)](#4-database-normalization-analysis-1nf-to-3nf--bcnf)
5. [SQL Implementation Reference](#5-sql-implementation-reference)
6. [ACID Properties Implementation in TicketHub](#6-acid-properties-implementation-in-tickethub)
7. [Concurrency Control & Deadlock Prevention](#7-concurrency-control--deadlock-prevention)
8. [Comprehensive Testing & Verification Matrix](#8-comprehensive-testing--verification-matrix)
9. [College Viva Defense & Oral Examination Guide](#9-college-viva-defense--oral-examination-guide)

---

# 1. Project Overview & Requirements Analysis

### 1.1 Problem Statement
Conventional ticketing platforms often suffer from concurrency bottlenecks, race conditions (such as double-booking identical seats during peak traffic), lost seat inventory due to abandoned carts, and data corruption during unexpected gateway interruptions. 

TicketHub resolves these challenges by introducing an ACID-compliant transactional booking engine with pessimistic row-level locking, automated 5-minute temporary holds, cryptographic verification, and scannable digital QR ticketing.

### 1.2 Objectives
1. Design an enterprise-grade relational database schema adhering strictly to Peter Chen notation (1976) and normalized to Third Normal Form (3NF) / Boyce-Codd Normal Form (BCNF).
2. Implement pessimistic row-level locking (`SELECT ... FOR UPDATE`) in MySQL InnoDB to eliminate race conditions and double-booking.
3. Enforce a 5-minute temporary holding window (`RESERVATION`) with dual-layer automatic seat release.
4. Architect a resilient 1:M payment retry mechanism without prematurely releasing reserved seats.
5. Provide a role-based administrative dashboard computing live real-time metrics directly from relational queries.

### 1.3 Scope
TicketHub covers four major entertainment verticals:
- **Movies** (Multiplex cinemas with screen orientations)
- **Concerts** (Arenas and stadiums with VIP/General admission)
- **Sports** (Stadium matches with tiered seating)
- **College Fests** (Campus auditoriums and cultural fests)

### 1.4 Functional Requirements
- **FR-1 Authentication & Security**: Customer registration, secure login with bcrypt password hashing (10 salt rounds), signed JWT tokens, and role-based access control (RBAC).
- **FR-2 Event Discovery & Search**: Multi-facet search by title, category, city, date range, and sorting.
- **FR-3 Interactive Seat Selection**: Dynamic 2D auditorium grid (7 Rows A–G, 8 Columns, 56 seats) categorized into VIP, Premium, and Regular tiers with dynamic pricing.
- **FR-4 Five-Minute Atomic Reservation**: Holding selected seats under an exclusive transaction lock with server-side expiry tracking.
- **FR-5 Payment Gateway & Verification**: Support for Razorpay test mode and an interactive development simulator with cryptographic signature verification.
- **FR-6 Digital QR Pass Generation**: Unique encrypted ticket tokens (`THB-TKT-*`) embedded in Base64 scannable QR code data URLs.
- **FR-7 Booking Management & Cancellation**: View Upcoming, Past, and Cancelled bookings; cancel eligible tickets with atomic seat release.
- **FR-8 Administrative Dashboard**: Real-time KPI aggregation, Event CRUD with auto-grid seat generation, Venue management, and transaction auditing.

### 1.5 Non-Functional Requirements
- **NFR-1 Concurrency & Data Integrity**: Strict isolation level (REPEATABLE READ) guaranteeing zero double-booking under concurrent load.
- **NFR-2 Latency & Performance**: Sub-50ms query execution leveraging composite B-tree indexes.
- **NFR-3 Security**: HTTP security headers (Helmet), IP-based rate limiting (express-rate-limit), sanitized parameterized queries, and strict CORS.

---

# 2. Conceptual Database Design (Peter Chen ER Model)

The database schema strictly adheres to the original Peter Chen (1976) ER notation:
- **Entities**: Represented as Rectangles.
- **Weak / Bridge Entities**: Rectangles with composite primary keys.
- **Relationships**: Represented as Diamonds.
- **Attributes**: Represented as Ovals connected to their respective entity or relationship.
- **Primary Keys**: Underlined attribute names.
- **Multiplicities**: Explicitly labeled on edges (`1 : 1`, `1 : N`, `M : N`).

```
                +-------------------+
                |       USER        |
                +-------------------+
                          | 1
                          | creates
                          | N
                +-------------------+
                |    RESERVATION    |
                +-------------------+
                    /             \
             1     /               \ 1
      held in     /                 \ converts into (1:0..1)
                 /                   \
+-------------------+             +-------------------+
| RESERVATION_SEATS |             |      BOOKING      |
+-------------------+             +-------------------+
        | N                               | 1
        | references                      | generates
        | 1                               | N
+-------------------+             +-------------------+
|    EVENT_SEAT     |             |      PAYMENT      |
+-------------------+             +-------------------+
        | N                               | 1
        | belongs to                      | generates
        | 1                               | N
+-------------------+             +-------------------+
|       EVENT       |             |      TICKET       |
+-------------------+             +-------------------+
        | N                               | N
        | hosted at                       | binds to
        | 1                               | 1
+-------------------+             +-------------------+
|       VENUE       |             |   BOOKING_SEATS   |
+-------------------+             +-------------------+
```

### Critical Architectural Decisions:
1. **No Direct USER -> BOOKING Relationship**:  
   The user maps exclusively through `RESERVATION` (`BOOKING -> RESERVATION -> USER`). This guarantees by relational constraint that no booking can exist without originating from an authenticated 5-minute atomic hold.
2. **1 : 0..1 Multiplicity (RESERVATION -> BOOKING)**:  
   A reservation converts into at most one confirmed booking. If the customer abandons the checkout or the 5 minutes elapse, zero bookings are generated and the hold expires cleanly.
3. **1 : M Payment Retry Architecture**:  
   Multiple payment records can point to a single `booking_id`. If an initial UPI transaction fails or times out, the user can retry payment without losing their held seats.

---

# 3. Relational Schema & Complete Data Dictionary

The schema contains 10 core tables in MySQL 8.0+ InnoDB engine:

### 3.1 Table: `user`
Stores customer and administrator profiles.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique identifier for each user |
| `name` | VARCHAR(100) | NOT NULL | Full name of the user |
| `email` | VARCHAR(100) | NOT NULL, UNIQUE | User email address (login credential) |
| `password_hash` | VARCHAR(255) | NOT NULL | Salted bcrypt password hash |
| `phone` | VARCHAR(15) | NULL | Contact phone number |
| `role` | ENUM('customer','admin') | NOT NULL, DEFAULT 'customer' | Role-based authorization |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Account creation timestamp |

### 3.2 Table: `venue`
Physical locations hosting events.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `venue_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique venue identifier |
| `venue_name` | VARCHAR(150) | NOT NULL | Name of the venue / auditorium |
| `city` | VARCHAR(100) | NOT NULL | City location |
| `address` | TEXT | NOT NULL | Full physical address |
| `capacity` | INT | NOT NULL | Total audience capacity |

### 3.3 Table: `event`
Scheduled entertainment events.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `event_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique event identifier |
| `venue_id` | INT | NOT NULL, FK -> `venue(venue_id)` | Venue where event is hosted |
| `title` | VARCHAR(200) | NOT NULL | Event headline title |
| `description` | TEXT | NULL | Full synopsis and details |
| `event_date` | DATE | NOT NULL | Scheduled calendar date |
| `start_time` | TIME | NOT NULL | Performance start time |
| `end_time` | TIME | NULL | Performance end time |
| `event_type` | VARCHAR(50) | NOT NULL | Category (CONCERT, MOVIE, etc.) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'ACTIVE' | Lifecycle (ACTIVE, CANCELLED) |
| `image_url` | VARCHAR(255) | NULL | Banner photography path |

### 3.4 Table: `event_seat`
Individual seat instances per event with tiered pricing.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `event_seat_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique seat instance identifier |
| `event_id` | INT | NOT NULL, FK -> `event(event_id)` | Associated event |
| `seat_number` | VARCHAR(10) | NOT NULL | Alphanumeric label (e.g., A1, D4) |
| `seat_type` | VARCHAR(20) | NOT NULL | Tier: VIP, PREMIUM, REGULAR |
| `price` | DECIMAL(10,2) | NOT NULL | Base seat ticket price |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'AVAILABLE' | AVAILABLE, RESERVED, BOOKED |

*Unique Constraint*: `UNIQUE (event_id, seat_number)` guarantees no duplicate seat coordinates within the same event.

### 3.5 Table: `reservation`
Represents an active 5-minute atomic lock.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `reservation_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique reservation ID |
| `user_id` | INT | NOT NULL, FK -> `user(user_id)` | Holding customer ID |
| `event_id` | INT | NOT NULL, FK -> `event(event_id)` | Target event ID |
| `reservation_time` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Hold creation timestamp |
| `expires_at` | TIMESTAMP | NOT NULL | Absolute expiry (creation + 5 min) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'PENDING' | PENDING, CONVERTED, EXPIRED, CANCELLED |

### 3.6 Table: `reservation_seats`
Bridge entity associating reserved seats with a reservation.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `reservation_id` | INT | NOT NULL, FK -> `reservation` | Composite PK part 1 |
| `event_seat_id` | INT | NOT NULL, FK -> `event_seat` | Composite PK part 2 |

### 3.7 Table: `booking`
Confirmed customer order record.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `booking_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Permanent booking ID |
| `reservation_id` | INT | NOT NULL, UNIQUE, FK -> `reservation` | 1:1 holding reference |
| `booking_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Confirmation timestamp |
| `total_amount` | DECIMAL(10,2) | NOT NULL | Gross total paid |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'CONFIRMED' | PENDING, CONFIRMED, CANCELLED |

### 3.8 Table: `booking_seats`
Immutable price snapshot of booked seats.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `booking_id` | INT | NOT NULL, FK -> `booking` | Composite PK part 1 |
| `event_seat_id` | INT | NOT NULL, FK -> `event_seat` | Composite PK part 2 |
| `price` | DECIMAL(10,2) | NOT NULL | Locked transaction price |

### 3.9 Table: `payment`
Gateway transaction ledger.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `payment_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Ledger payment ID |
| `booking_id` | INT | NOT NULL, FK -> `booking` | Associated booking ID |
| `amount` | DECIMAL(10,2) | NOT NULL | Transaction amount |
| `payment_method` | ENUM('UPI','CARD','NET_BANKING','CASH') | NOT NULL | Payment method |
| `payment_status` | VARCHAR(20) | NOT NULL, DEFAULT 'PENDING' | PENDING, SUCCESS, FAILED, REFUNDED |
| `transaction_reference` | VARCHAR(100) | NOT NULL | Unique transaction ref |
| `razorpay_order_id` | VARCHAR(100) | NULL | Razorpay order ID |
| `razorpay_payment_id` | VARCHAR(100) | NULL | Razorpay payment ID |
| `razorpay_signature` | VARCHAR(255) | NULL | Cryptographic HMAC signature |
| `payment_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Payment attempt timestamp |

### 3.10 Table: `ticket`
Digital admission pass with scannable verification token.
| Column | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `ticket_id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique ticket pass ID |
| `booking_id` | INT | NOT NULL, FK -> `booking` | Parent booking ID |
| `event_seat_id` | INT | NOT NULL, FK -> `event_seat` | Assigned seat ID |
| `qr_code` | VARCHAR(255) | NOT NULL, UNIQUE | Scannable token (`THB-TKT-*`) |
| `ticket_status` | VARCHAR(20) | NOT NULL, DEFAULT 'VALID' | VALID, USED, CANCELLED |
| `issue_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ticket issuance timestamp |

---

# 4. Database Normalization Analysis (1NF to 3NF / BCNF)

A primary academic criterion is proving that the relational schema is normalized.

### 4.1 First Normal Form (1NF)
**Rule**: All column values must be atomic (no repeating groups, comma-separated lists, or arrays).
- **Compliance**:
  - In `reservation_seats`, rather than storing `seat_ids = "101, 102, 103"` in `reservation`, each seat is modeled as an independent row with composite primary key `(reservation_id, event_seat_id)`.
  - In `booking_seats`, each booked seat is an independent tuple.

### 4.2 Second Normal Form (2NF)
**Rule**: Table must be in 1NF, and all non-key attributes must be fully functionally dependent on the primary key (no partial dependencies on part of a composite key).
- **Compliance**:
  - In bridge tables `reservation_seats(reservation_id, event_seat_id)`: Contains only foreign keys with zero partial dependencies.
  - In `booking_seats(booking_id, event_seat_id, price)`: The `price` represents the transaction snapshot price agreed upon for that specific seat in that specific booking; it is fully dependent on the composite key `(booking_id, event_seat_id)`.
  - Seat metadata (e.g., `seat_number`, `seat_type`) is strictly factored into `event_seat` and not duplicated in the bridge tables.

### 4.3 Third Normal Form (3NF)
**Rule**: Table must be in 2NF, and no non-key attribute is transitively dependent on the primary key (no $X \rightarrow Y$ and $Y \rightarrow Z$).
- **Compliance**:
  - `event` stores `venue_id`. Venue details (`venue_name`, `city`, `address`, `capacity`) are factored into the `venue` table. If stored in `event`, `event_id -> venue_id -> city` would create a transitive dependency.
  - `booking` references `reservation_id`. User details are retrieved via `reservation.user_id -> user.user_id`. `booking` does not duplicate customer names, emails, or phone numbers.
  - Every determinant in all 10 tables is a superkey, fulfilling **Boyce-Codd Normal Form (BCNF)**.

---

# 5. SQL Implementation Reference

### 5.1 Dynamic Starting Price and Available Seats Calculation
Uses `LEFT JOIN`, `GROUP BY`, and aggregate functions `MIN()` and conditional `SUM()`:
```sql
SELECT 
    e.event_id,
    e.title,
    e.event_type,
    v.venue_name,
    v.city,
    COALESCE(MIN(es.price), 0) AS min_price,
    COUNT(es.event_seat_id) AS total_seats,
    COALESCE(SUM(CASE WHEN es.status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS available_seats
FROM event e
JOIN venue v ON e.venue_id = v.venue_id
LEFT JOIN event_seat es ON e.event_id = es.event_id
WHERE e.status != 'CANCELLED'
GROUP BY e.event_id, v.venue_id
ORDER BY e.event_date ASC;
```

### 5.2 Five-Minute Hold Creation with Row-Level Locking
```sql
START TRANSACTION;

-- 1. Pessimistic exclusive row lock on selected seats
SELECT event_seat_id, status 
FROM event_seat 
WHERE event_seat_id IN (101, 102) AND event_id = 1
FOR UPDATE;

-- 2. Create reservation with 5-minute expiry
INSERT INTO reservation (user_id, event_id, expires_at, status)
VALUES (1, 1, DATE_ADD(NOW(), INTERVAL 5 MINUTE), 'PENDING');

SET @res_id = LAST_INSERT_ID();

-- 3. Associate seats with reservation
INSERT INTO reservation_seats (reservation_id, event_seat_id)
VALUES (@res_id, 101), (@res_id, 102);

-- 4. Mark seats as RESERVED
UPDATE event_seat 
SET status = 'RESERVED' 
WHERE event_seat_id IN (101, 102);

COMMIT;
```

### 5.3 Automated Expiry Cleanup Query
Executed on-demand and by background worker:
```sql
UPDATE event_seat es
JOIN reservation_seats rs ON es.event_seat_id = rs.event_seat_id
JOIN reservation r ON rs.reservation_id = r.reservation_id
SET es.status = 'AVAILABLE'
WHERE r.status = 'PENDING' 
  AND r.expires_at < NOW() 
  AND es.status = 'RESERVED';

UPDATE reservation 
SET status = 'EXPIRED' 
WHERE status = 'PENDING' AND expires_at < NOW();
```

---

# 6. ACID Properties Implementation in TicketHub

| Property | Database Concept | TicketHub Implementation |
| :--- | :--- | :--- |
| **Atomicity** | All-or-nothing execution | Wrapping seat booking into `connection.beginTransaction()`. If seat 2 is unavailable or signature fails, `connection.rollback()` undoes all inserts and updates. |
| **Consistency** | Database transitions only between valid states | Foreign key constraints (`fk_reservation_user`, `fk_ticket_booking_seat`) and Unique constraints (`UNIQUE(event_id, seat_number)`) prevent orphan or duplicate records. |
| **Isolation** | Concurrent transactions do not interfere | Row-level locking (`SELECT ... FOR UPDATE`) under InnoDB's `REPEATABLE READ` isolation level blocks competing transactions until the holding lock commits or rolls back. |
| **Durability** | Committed data survives system crashes | InnoDB write-ahead redo log (`ib_logfile`) guarantees committed bookings, tickets, and payments persist on disk even during power failures. |

---

# 7. Concurrency Control & Deadlock Prevention

### 7.1 How Double-Booking Is Eliminated
When User A and User B simultaneously click "Confirm Seats" for seat `D4`:
1. Both requests invoke `POST /api/seats/reserve`.
2. Both initiate MySQL transactions.
3. User A's transaction reaches `SELECT ... FOR UPDATE` microseconds earlier. InnoDB places an **exclusive row lock (X-lock)** on row `D4`.
4. User B's transaction attempts `SELECT ... FOR UPDATE` on `D4`. InnoDB forces User B into a wait queue until User A's lock is released.
5. User A's transaction verifies status is `AVAILABLE`, updates `D4` to `RESERVED`, and commits.
6. The lock is released. User B's query resumes execution and reads `status = 'RESERVED'`.
7. User B's transaction immediately encounters `if (unavailableSeats.length > 0)`, triggers `connection.rollback()`, and returns `HTTP 409 Conflict`.

### 7.2 Deadlock Prevention
To prevent cyclic wait deadlocks when reserving multiple seats (e.g. User A holds seat 10 and wants 11; User B holds seat 11 and wants 10), TicketHub sorts `seatIds` numerically in ascending order before executing `WHERE event_seat_id IN (?) FOR UPDATE`. Consistent resource locking order mathematically eliminates circular wait conditions (Coffman Conditions).

---

# 8. Comprehensive Testing & Verification Matrix

All 35 master test cases executed against the live system and passed:

| Test ID | Module | Scenario Description | Expected Result | Actual Result | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | System | Live DB health-check probe | HTTP 200, status: healthy | HTTP 200, status: healthy | ✅ PASS |
| **TC-02** | Security | Helmet HTTP security headers | X-Content-Type-Options active | Present in response | ✅ PASS |
| **TC-03** | Auth | Customer account registration | HTTP 201, bcrypt hash stored | HTTP 201, JWT returned | ✅ PASS |
| **TC-04** | Auth | Duplicate registration block | HTTP 409 Conflict | HTTP 409 Conflict | ✅ PASS |
| **TC-05** | Auth | Customer authentication | HTTP 200, token issued | HTTP 200, token issued | ✅ PASS |
| **TC-06** | Auth | Invalid password rejection | HTTP 401 Unauthorized | HTTP 401 Unauthorized | ✅ PASS |
| **TC-07** | Auth | Protected route validation | HTTP 200, user identity | HTTP 200, user identity | ✅ PASS |
| **TC-08** | Auth | Admin role verification | HTTP 200, role = 'admin' | HTTP 200, role = 'admin' | ✅ PASS |
| **TC-09** | Security | Customer RBAC barrier | HTTP 403 Forbidden | HTTP 403 Forbidden | ✅ PASS |
| **TC-10** | Events | Event catalog listing | HTTP 200, array of events | HTTP 200, 9 events loaded | ✅ PASS |
| **TC-11** | Events | Keyword search filter | HTTP 200, filtered title | HTTP 200, Kalki returned | ✅ PASS |
| **TC-12** | Events | Category filter (MOVIE) | HTTP 200, event_type = MOVIE | HTTP 200, movies returned | ✅ PASS |
| **TC-13** | Events | Event details with tiers | HTTP 200, venue + tiers | HTTP 200, tiers present | ✅ PASS |
| **TC-14** | Events | Invalid event ID handling | HTTP 404 Not Found | HTTP 404 Not Found | ✅ PASS |
| **TC-15** | Seats | 2D seat grid retrieval | HTTP 200, 7 rows A-G | HTTP 200, 56 seats | ✅ PASS |
| **TC-16** | Seats | Available seat verification | > 0 seats available | Verified available seats | ✅ PASS |
| **TC-17** | Booking | 5-minute atomic reservation | HTTP 201, expires_at set | HTTP 201, 300s timer | ✅ PASS |
| **TC-18** | Booking | Double-booking prevention | HTTP 409 Conflict | HTTP 409 Conflict | ✅ PASS |
| **TC-19** | Booking | Invalid seat ID rejection | HTTP 400 Bad Request | HTTP 400 Bad Request | ✅ PASS |
| **TC-20** | Payments | Pre-payment pending booking | HTTP 200, PENDING booking | HTTP 200, booking created | ✅ PASS |
| **TC-21** | Payments | Payment failure tracking | HTTP 200, hold preserved | HTTP 200, hold active | ✅ PASS |
| **TC-22** | Security | Tampered HMAC signature | HTTP 400 Bad Request | HTTP 400 Bad Request | ✅ PASS |
| **TC-23** | Payments | Verified payment confirmation| HTTP 200, status CONFIRMED | HTTP 200, CONFIRMED | ✅ PASS |
| **TC-24** | Payments | Replay callback idempotency | HTTP 200, existing tickets | HTTP 200, no dupe write | ✅ PASS |
| **TC-25** | Tickets | Unique ticket token format | THB-TKT-* format | Verified THB-TKT-* | ✅ PASS |
| **TC-26** | Tickets | Gate scanner QR verification | HTTP 200, valid: true | HTTP 200, valid: true | ✅ PASS |
| **TC-27** | Booking | Customer My Bookings list | HTTP 200, upcoming booking | HTTP 200, booking present | ✅ PASS |
| **TC-28** | Booking | Cancellation & seat release | HTTP 200, seat AVAILABLE | HTTP 200, seat released | ✅ PASS |
| **TC-29** | Tickets | Scanner gate rejection | valid: false (CANCELLED) | valid: false (CANCELLED) | ✅ PASS |
| **TC-30** | Admin | Dashboard real-time KPIs | HTTP 200, live metrics | HTTP 200, live metrics | ✅ PASS |
| **TC-31** | Admin | Event management audit | HTTP 200, event list | HTTP 200, event list | ✅ PASS |
| **TC-32** | Admin | Venues directory audit | HTTP 200, venue list | HTTP 200, 7 venues | ✅ PASS |
| **TC-33** | Admin | Customer bookings audit | HTTP 200, booking history | HTTP 200, booking history | ✅ PASS |
| **TC-34** | Admin | Payments transaction ledger | HTTP 200, gateway records | HTTP 200, payment list | ✅ PASS |
| **TC-35** | Admin | User accounts directory | HTTP 200, accounts list | HTTP 200, accounts list | ✅ PASS |

---

# 9. College Viva Defense & Oral Examination Guide

### Q1: Why did you not connect USER directly to BOOKING?
**Answer**: In commercial ticketing, every booking must originate from an authenticated reservation hold. By routing `USER -> RESERVATION -> BOOKING`, the database schema itself guarantees that an unheld seat can never be accidentally booked, maintaining referential and process integrity.

### Q2: How do you prevent two customers from booking the same seat simultaneously?
**Answer**: We utilize MySQL InnoDB row-level locking via `SELECT ... FOR UPDATE` inside an ACID transaction. When the first customer selects a seat, an exclusive X-lock is acquired. The second transaction is blocked until the first finishes. Once committed, the second transaction reads `status = 'RESERVED'` and triggers a transaction rollback with `HTTP 409 Conflict`.

### Q3: What happens if a customer reserves a seat but closes their browser?
**Answer**: Each reservation stores `expires_at = DATE_ADD(NOW(), INTERVAL 5 MINUTE)`. We maintain a dual-layer release mechanism:
1. An automated background worker runs every 30 seconds to sweep expired rows and update `event_seat.status` back to `AVAILABLE`.
2. A lazy sweep is triggered on-demand before every seat query or reservation attempt.

### Q4: In what Normal Form is the TicketHub database?
**Answer**: The database is normalized to **Third Normal Form (3NF)** and **BCNF**. All attributes are atomic (1NF), all non-key attributes depend on the complete primary key (2NF), and there are zero transitive dependencies between non-key attributes (3NF).

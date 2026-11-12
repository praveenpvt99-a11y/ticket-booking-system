-- Seed script to enrich existing ticket_booking database for Phase 1
-- Safe and idempotent: preserves existing users, venues, events, and seats

USE ticket_booking;

-- Add image_url column to event if it doesn't already exist
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = 'ticket_booking' 
  AND TABLE_NAME = 'event' 
  AND COLUMN_NAME = 'image_url';

SET @stmt = IF(@col_exists = 0, 'ALTER TABLE event ADD COLUMN image_url VARCHAR(255) NULL;', 'SELECT 1;');
PREPARE alter_if_not_exists FROM @stmt;
EXECUTE alter_if_not_exists;
DEALLOCATE PREPARE alter_if_not_exists;

-- Ensure sample venues exist
INSERT IGNORE INTO venue (venue_id, venue_name, address, city, capacity) VALUES
(1, 'Mysore Palace Grounds', 'Sayyaji Rao Road, Agrahara', 'Mysuru', 5000),
(2, 'Convention Centre', 'Hebbal Industrial Area', 'Mysuru', 2000),
(3, 'INOX Mysuru', 'Mall of Mysore, MG Road', 'Mysuru', 450),
(4, 'JSS STU Campus', 'University Campus Road, Manasagangothri', 'Mysuru', 3500),
(5, 'Chamundi Stadium', 'Vani Vilas Road, Lakshmipuram', 'Mysuru', 8000),
(6, 'PVR IMAX Koramangala', 'Forum Mall, Hosur Road', 'Bengaluru', 600),
(7, 'Bengaluru Football Arena', 'Ashok Nagar, Richmond Town', 'Bengaluru', 12000);

-- Update existing 2 events with rich descriptions, dates, and images
UPDATE event SET 
    title = 'Live Music Concert 2027', 
    description = 'Experience an unforgettable night of music, energy and live performances by leading artists. A grand blend of melody, lights and celebration in the royal city of Mysuru. Features top indie rock and fusion artists.', 
    event_date = '2027-01-15',
    start_time = '18:00:00',
    end_time = '22:00:00',
    event_type = 'CONCERT',
    status = 'UPCOMING',
    image_url = '/images/events/concert.jpg'
WHERE event_id = 1;

UPDATE event SET 
    title = 'College Fest – TechUtsav', 
    description = 'The flagship annual techno-cultural celebration featuring hackathons, battle of bands, dance face-offs, tech exhibitions, and celebrity music night. Join thousands of passionate students from across the nation.', 
    event_date = '2027-02-05',
    start_time = '09:00:00',
    end_time = '20:00:00',
    event_type = 'COLLEGE_EVENT',
    status = 'UPCOMING',
    image_url = '/images/events/collegefest.jpg'
WHERE event_id = 2;

-- Insert remaining events matching the design mockup and categories
INSERT IGNORE INTO event (event_id, venue_id, title, description, event_date, start_time, end_time, event_type, status, image_url) VALUES
(3, 3, 'Kalki 2898 AD', 'A mythological sci-fi epic set in a post-apocalyptic future where the modern world collides with ancient prophecy. Starring superstar ensemble cast in stunning Dolby Atmos and 4K projection.', '2027-01-20', '16:00:00', '19:15:00', 'MOVIE', 'UPCOMING', '/images/events/movie.jpg'),
(4, 5, 'Cricket – India vs Australia', 'The ultimate clash of titans! Team India takes on Australia in an exhilarating international showdown under the floodlights at Chamundi Stadium. Experience edge-of-the-seat action with thousands of passionate fans.', '2027-02-12', '14:00:00', '22:00:00', 'SPORTS', 'UPCOMING', '/images/events/sports.jpg'),
(5, 1, 'Sunburn EDM Arena Tour', 'Asia\'s biggest electronic dance music festival brings international headliner DJs, breathtaking lasers, pyrotechnics, and bass-heavy anthems to Mysore Palace Grounds.', '2027-03-05', '17:00:00', '23:00:00', 'CONCERT', 'UPCOMING', '/images/events/concert.jpg'),
(6, 6, 'Avengers: Secret Wars (IMAX 3D)', 'The multiverse collapses as heroes from across dimensions unite to battle the greatest cosmic threat in history. Experience cutting-edge IMAX 3D visual spectacle and immersive sound.', '2027-02-28', '18:30:00', '21:45:00', 'MOVIE', 'UPCOMING', '/images/events/movie.jpg'),
(7, 4, 'National Robotics & Coding Fest', 'Inter-collegiate tech championship with competitive coding, autonomous line-following bot battles, drone racing, and venture pitch stages with cash rewards.', '2027-02-18', '09:30:00', '17:30:00', 'COLLEGE_EVENT', 'UPCOMING', '/images/events/collegefest.jpg'),
(8, 7, 'Pro Kabaddi Super League', 'High-intensity kabaddi championship clash featuring world-class raiders and defenders battling for the championship trophy in an electrifying atmosphere.', '2027-03-14', '18:00:00', '21:30:00', 'SPORTS', 'UPCOMING', '/images/events/sports.jpg');

-- Ensure realistic seat pricing for all events so explore and detail views have real prices
-- Event 1 seats (Live Music Concert)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(1, 'A1', 'VIP', 1500.00, 'AVAILABLE'),
(1, 'A2', 'VIP', 1500.00, 'AVAILABLE'),
(1, 'B1', 'PREMIUM', 998.00, 'AVAILABLE'),
(1, 'B2', 'PREMIUM', 998.00, 'AVAILABLE'),
(1, 'C1', 'REGULAR', 499.00, 'AVAILABLE'),
(1, 'C2', 'REGULAR', 499.00, 'AVAILABLE'),
(1, 'C3', 'REGULAR', 499.00, 'AVAILABLE'),
(1, 'C4', 'REGULAR', 499.00, 'AVAILABLE');

-- Event 2 seats (TechUtsav)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(2, 'VIP-1', 'VIP', 500.00, 'AVAILABLE'),
(2, 'VIP-2', 'VIP', 500.00, 'AVAILABLE'),
(2, 'REG-1', 'REGULAR', 200.00, 'AVAILABLE'),
(2, 'REG-2', 'REGULAR', 200.00, 'AVAILABLE'),
(2, 'REG-3', 'REGULAR', 200.00, 'AVAILABLE');

-- Event 3 seats (Kalki 2898 AD)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(3, 'A1', 'REGULAR', 150.00, 'AVAILABLE'),
(3, 'A2', 'REGULAR', 150.00, 'AVAILABLE'),
(3, 'B1', 'PREMIUM', 250.00, 'AVAILABLE'),
(3, 'B2', 'PREMIUM', 250.00, 'AVAILABLE'),
(3, 'C1', 'VIP', 350.00, 'AVAILABLE');

-- Event 4 seats (Cricket India vs Australia)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(4, 'STAND-1', 'REGULAR', 800.00, 'AVAILABLE'),
(4, 'STAND-2', 'REGULAR', 800.00, 'AVAILABLE'),
(4, 'PAVILION-1', 'PREMIUM', 1800.00, 'AVAILABLE'),
(4, 'BOX-1', 'VIP', 3500.00, 'AVAILABLE');

-- Event 5 seats (Sunburn EDM Arena)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(5, 'GA-1', 'REGULAR', 1200.00, 'AVAILABLE'),
(5, 'VIP-1', 'VIP', 3000.00, 'AVAILABLE');

-- Event 6 seats (Avengers Secret Wars)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(6, 'IMAX-1', 'REGULAR', 280.00, 'AVAILABLE'),
(6, 'IMAX-VIP', 'VIP', 650.00, 'AVAILABLE');

-- Event 7 seats (Robotics Fest)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(7, 'PASS-1', 'REGULAR', 150.00, 'AVAILABLE'),
(7, 'PASS-VIP', 'VIP', 400.00, 'AVAILABLE');

-- Event 8 seats (Pro Kabaddi)
INSERT IGNORE INTO event_seat (event_id, seat_number, seat_type, price, status) VALUES
(8, 'EAST-1', 'REGULAR', 300.00, 'AVAILABLE'),
(8, 'VIP-RINGSIDE', 'VIP', 1200.00, 'AVAILABLE');

-- Sample test data (fake, for testing only)

INSERT INTO Citizens (full_name, email, phone, password_hash) VALUES
('Test Citizen One', 'citizen1@example.com', '9000000001', 'not-a-real-hash-1'),
('Test Citizen Two', 'citizen2@example.com', '9000000002', 'not-a-real-hash-2');

INSERT INTO Locations (state, district, city_or_village, area_name, latitude, longitude) VALUES
('Maharashtra', 'Mumbai City',  'Mumbai',      'Central Mumbai', 19.076000, 72.877700),
('Maharashtra', 'Nagpur',       'Nagpur',      'City Centre',    21.145800, 79.088200),
('Odisha',      'Khordha',      'Bhubaneswar', 'Old Town',       20.296100, 85.824500),
('Uttarakhand', 'Haridwar',     'Haridwar',    'Har Ki Pauri',   29.945700, 78.164200);

INSERT INTO Citizens_Locations (citizen_id, location_id, is_primary) VALUES
(1, 1, TRUE),
(1, 2, FALSE),
(2, 4, TRUE);

INSERT INTO Alerts (location_id, risk_level, message_text) VALUES
(1, 'High',     'TEST ALERT: heavy rainfall forecast for Mumbai.'),
(4, 'Moderate', 'TEST ALERT: rising river levels near Haridwar.');

INSERT INTO Messages (alert_id, message_content, channel) VALUES
(1, 'TEST: High rainfall risk in Mumbai.', 'SMS'),
(2, 'TEST: Moderate river risk in Haridwar.', 'Email');

INSERT INTO Messages_Deliveries (message_id, citizen_id, delivery_status, sent_at, retry_count) VALUES
(1, 1, 'Sent',   now(), 0),
(2, 2, 'Failed', now(), 2);
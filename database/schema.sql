-- ==========================================
-- EVENT MANAGEMENT AND REGISTRATION SYSTEM
-- DATABASE: event_management
-- ==========================================

-- 1. CREATE DATABASE
CREATE DATABASE event_management;


-- Connect to event_management before running
-- the remaining SQL commands.


-- ==========================================
-- 2. USERS TABLE
-- Admin, Organizer and Attendee
-- ==========================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'attendee'
    CHECK (role IN ('admin', 'organizer', 'attendee')),

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 3. CATEGORIES TABLE
-- ==========================================

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 4. EVENTS TABLE
-- ==========================================

CREATE TABLE events (
    id SERIAL PRIMARY KEY,

    organizer_id INT NOT NULL,
    category_id INT NOT NULL,

    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,

    location VARCHAR(200) NOT NULL,

    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    capacity INT NOT NULL CHECK (capacity > 0),

    image_url TEXT,
    image_public_id VARCHAR(255),

    status VARCHAR(20) DEFAULT 'draft'
    CHECK (
        status IN ('draft', 'published', 'cancelled', 'completed')
    ),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_organizer
        FOREIGN KEY (organizer_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT,

    CONSTRAINT valid_event_time
        CHECK (end_time > start_time)
);


-- ==========================================
-- 5. REGISTRATIONS TABLE
-- Registration, Cancellation and Check-in
-- ==========================================

CREATE TABLE registrations (
    id SERIAL PRIMARY KEY,

    attendee_id INT NOT NULL,
    event_id INT NOT NULL,

    status VARCHAR(20) DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'cancelled')),

    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    checked_in BOOLEAN DEFAULT FALSE,
    check_in_time TIMESTAMP,

    CONSTRAINT fk_attendee
        FOREIGN KEY (attendee_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_event
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE RESTRICT,

    CONSTRAINT unique_registration
        UNIQUE (attendee_id, event_id),

    CONSTRAINT valid_checkin
        CHECK (
            (checked_in = FALSE AND check_in_time IS NULL)
            OR
            (checked_in = TRUE AND check_in_time IS NOT NULL)
        )
);


-- ==========================================
-- 6. NOTIFICATIONS TABLE
-- ==========================================

CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,

    user_id INT NOT NULL,

    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,

    is_read BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- ==========================================
-- 7. INSERT DEFAULT EVENT CATEGORIES
-- ==========================================

INSERT INTO categories (name, description)
VALUES
('Technology', 'Tech expos and conferences'),
('Music', 'Music concerts and Qawali nights'),
('Sports', 'Sports competitions and tournaments'),
('Food', 'Food festivals and exhibitions'),
('Education', 'Educational seminars and workshops'),
('Entertainment', 'Entertainment and cultural events'),
('National Events', 'National days and celebrations');


-- ==========================================
-- 8. CREATE INDEXES
-- ==========================================

CREATE INDEX idx_users_email
ON users(email);

CREATE INDEX idx_events_organizer
ON events(organizer_id);

CREATE INDEX idx_events_category
ON events(category_id);

CREATE INDEX idx_events_date
ON events(event_date);

CREATE INDEX idx_events_status
ON events(status);

CREATE INDEX idx_registrations_attendee
ON registrations(attendee_id);

CREATE INDEX idx_registrations_event
ON registrations(event_id);

CREATE INDEX idx_registrations_status
ON registrations(status);

CREATE INDEX idx_notifications_user
ON notifications(user_id);

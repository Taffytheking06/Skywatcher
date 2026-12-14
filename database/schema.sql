
CREATE TABLE Citizens (
    citizen_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    phone          VARCHAR(20),
    password_hash  TEXT NOT NULL,
    account_status VARCHAR(20) NOT NULL DEFAULT 'Active'
                   CHECK (account_status IN ('Active', 'Suspended', 'Deleted')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE Locations (
    location_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state           VARCHAR(100) NOT NULL,
    district        VARCHAR(100),
    city_or_village VARCHAR(150) NOT NULL,
    area_name       VARCHAR(150),
    latitude        NUMERIC(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude       NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180)
);

CREATE TABLE Citizens_Locations (
    citizen_id  INTEGER NOT NULL REFERENCES Citizens(citizen_id) ON DELETE CASCADE,
    location_id INTEGER NOT NULL REFERENCES Locations(location_id) ON DELETE CASCADE,
    is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (citizen_id, location_id)
);

CREATE TABLE Alerts (
    alert_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    location_id  INTEGER NOT NULL REFERENCES Locations(location_id) ON DELETE CASCADE,
    risk_level   VARCHAR(10) NOT NULL
                 CHECK (risk_level IN ('Low', 'Moderate', 'High', 'Critical')),
    message_text TEXT NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE Messages (
    message_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    alert_id        INTEGER NOT NULL REFERENCES Alerts(alert_id) ON DELETE CASCADE,
    message_content TEXT NOT NULL,
    channel         VARCHAR(20) NOT NULL
                    CHECK (channel IN ('SMS', 'Web Push', 'Webhook', 'Email')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE Messages_Deliveries (
    delivery_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    message_id      INTEGER NOT NULL REFERENCES Messages(message_id) ON DELETE CASCADE,
    citizen_id      INTEGER NOT NULL REFERENCES Citizens(citizen_id) ON DELETE CASCADE,
    delivery_status VARCHAR(20) NOT NULL DEFAULT 'Pending'
                    CHECK (delivery_status IN ('Pending', 'Sent', 'Delivered', 'Failed')),
    sent_at         TIMESTAMPTZ,
    delivered_at    TIMESTAMPTZ,
    retry_count     INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
    UNIQUE (message_id, citizen_id)
);
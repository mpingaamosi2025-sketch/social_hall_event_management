CREATE TABLE halls (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(160) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    capacity INT NOT NULL,
    standard_rental_price DECIMAL(12, 2) NULL,
    preparation_minutes INT NOT NULL,
    operational_status VARCHAR(20) NOT NULL,
    image VARCHAR(500) NULL,
    date_added DATE NOT NULL,
    CONSTRAINT chk_halls_capacity CHECK (capacity > 0),
    CONSTRAINT chk_halls_preparation CHECK (preparation_minutes >= 0),
    CONSTRAINT chk_halls_status CHECK (operational_status IN ('ACTIVE', 'MAINTENANCE', 'INACTIVE'))
);

CREATE TABLE hall_facilities (
    hall_id VARCHAR(64) NOT NULL,
    facility VARCHAR(80) NOT NULL,
    PRIMARY KEY (hall_id, facility),
    CONSTRAINT fk_hall_facilities_hall FOREIGN KEY (hall_id) REFERENCES halls (id) ON DELETE CASCADE
);

CREATE TABLE customers (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    email VARCHAR(254) NULL,
    notes VARCHAR(1000) NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT uk_customers_phone UNIQUE (phone),
    CONSTRAINT uk_customers_email UNIQUE (email)
);

CREATE TABLE reservations (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    reservation_code VARCHAR(32) NOT NULL,
    customer_id BIGINT NOT NULL,
    hall_id VARCHAR(64) NOT NULL,
    event_name VARCHAR(160) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    preparation_minutes INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    notes VARCHAR(2000) NULL,
    cancellation_reason VARCHAR(500) NULL,
    rejection_reason VARCHAR(500) NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT uk_reservations_code UNIQUE (reservation_code),
    CONSTRAINT chk_reservations_preparation CHECK (preparation_minutes >= 0),
    CONSTRAINT chk_reservations_status CHECK (status IN ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED')),
    CONSTRAINT fk_reservations_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
    CONSTRAINT fk_reservations_hall FOREIGN KEY (hall_id) REFERENCES halls (id)
);

CREATE INDEX ix_reservations_schedule ON reservations (hall_id, event_date, status, start_time);
CREATE INDEX ix_reservations_customer ON reservations (customer_id, event_date);

CREATE TABLE payments (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    payment_reference VARCHAR(40) NOT NULL,
    reservation_id BIGINT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    method VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL,
    recorded_on DATE NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT uk_payments_reference UNIQUE (payment_reference),
    CONSTRAINT chk_payments_amount CHECK (amount > 0),
    CONSTRAINT chk_payments_status CHECK (status = 'RECORDED'),
    CONSTRAINT fk_payments_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id)
);

CREATE INDEX ix_payments_recorded_on ON payments (recorded_on);

CREATE TABLE staff_profiles (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    email VARCHAR(254) NOT NULL,
    role VARCHAR(80) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    CONSTRAINT uk_staff_profiles_email UNIQUE (email),
    CONSTRAINT chk_staff_profiles_status CHECK (status IN ('ACTIVE', 'INVITED', 'INACTIVE'))
);

CREATE TABLE settings (
    setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
    setting_value VARCHAR(1000) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL
);

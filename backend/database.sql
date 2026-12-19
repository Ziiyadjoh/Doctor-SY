-- Schema aligned with the application queries.
-- Use this for a fresh database named "perle".

CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(16) NOT NULL CHECK (role IN ('admin', 'staff')),
    token_version INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id BIGSERIAL PRIMARY KEY,
    actor_user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    actor_username VARCHAR(64),
    action VARCHAR(64) NOT NULL,
    entity VARCHAR(64) NOT NULL,
    entity_id TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
    patient_id SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    dob DATE,
    telephone VARCHAR(20),
    address TEXT,
    archived_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
    appointment_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    appointment_date TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'waiting', 'completed', 'no_show', 'cancelled')),
    motif TEXT
);

CREATE TABLE IF NOT EXISTS consultations (
    consultation_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    notes TEXT,
    diagnosis TEXT,
    treatment TEXT,
    price NUMERIC(10, 2) DEFAULT 0 CHECK (price >= 0),
    consultation_date TIMESTAMP DEFAULT NOW(),
    archived_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prescriptions (
    prescription_id SERIAL PRIMARY KEY,
    consultation_id INT REFERENCES consultations (consultation_id) ON DELETE CASCADE,
    medication TEXT NOT NULL,
    dosage TEXT,
    duration TEXT
);

CREATE TABLE IF NOT EXISTS waiting_queue (
    queue_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    queue_number INT,
    status VARCHAR(20) DEFAULT 'waiting',
    queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    archived_at TIMESTAMP,
    archive_reason VARCHAR(32)
);

CREATE TABLE IF NOT EXISTS payments (
    payment_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_date TIMESTAMP DEFAULT NOW(),
    notes TEXT,
    idempotency_key UUID
);

CREATE TABLE IF NOT EXISTS history (
    history_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    consultation_id INT REFERENCES consultations (consultation_id) ON DELETE SET NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patients_nom_prenom ON patients(nom, prenom);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_waiting_queue_patient_id ON waiting_queue(patient_id);
CREATE INDEX IF NOT EXISTS idx_waiting_queue_status ON waiting_queue(status);
CREATE INDEX IF NOT EXISTS idx_consultations_patient_id ON consultations(patient_id);

-- Doctors
-- CREATE TABLE doctors (
--     doctor_id SERIAL PRIMARY KEY,
--     name VARCHAR(100) NOT NULL,
--     specialty VARCHAR(100),
--     phone VARCHAR(20)
-- );

-- Patients
CREATE TABLE patients (
    patient_id SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    dob DATE,
    telephone VARCHAR(20),
    adresse TEXT,
    -- address TEXT DEFAULT NULL
);

-- Appointments
CREATE TABLE appointments (
    appointment_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    appointment_date TIMESTAMP NOT NULL,
    status VARCHAR(20) DEFAULT 'pending'
);

-- Consultations
    CREATE TABLE consultations (
        consultation_id SERIAL PRIMARY KEY,
        patient_id INT REFERENCES appointments (appointment_id) ON DELETE CASCADE,
        notes TEXT,
        diagnosis TEXT,
        treatment TEXT,
        Price INT,
        consultation_date TIMESTAMP DEFAULT NOW()
    );

-- Prescriptions (linked to consultations, not directly to patients)
CREATE TABLE prescriptions (
    prescription_id SERIAL PRIMARY KEY,
    consultation_id INT REFERENCES consultations (consultation_id) ON DELETE CASCADE,
    medication TEXT NOT NULL,
    dosage TEXT,
    duration TEXT
);

-- Waiting Queue
CREATE TABLE waiting_queue (
    queue_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    queue_number INT,
    status VARCHAR(20) DEFAULT 'waiting'
);

-- Medical Records (general info not tied to one consultation)
CREATE TABLE medical_records (
    record_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    details TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Payments (linked to consultations to know which visit was paid)
CREATE TABLE payments (
    payment_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES consultations (consultation_id) ON DELETE CASCADE,
    amount DECIMAL(10, 2),
    payment_date TIMESTAMP DEFAULT NOW()
);

-- History (log of what happened to each patient)
CREATE TABLE history (
    history_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    consultation_id INT REFERENCES consultations (consultation_id) ON DELETE CASCADE,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Cabinet Settings
CREATE TABLE cabinet_settings (
    setting_id SERIAL PRIMARY KEY,
    setting_name VARCHAR(100) NOT NULL,
    setting_value TEXT,
    description TEXT
);

-- Daily Statistics (aggregated stats of all patients)
CREATE TABLE daily_statistics (
    stat_id SERIAL PRIMARY KEY,
    stat_date DATE DEFAULT CURRENT_DATE,
    total_patients INT DEFAULT 0,
    total_consultations INT DEFAULT 0,
    total_payments DECIMAL(10, 2) DEFAULT 0.0
);

-- Monthly History (per patient, aggregated view)
CREATE TABLE monthly_history (
    monthly_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES patients (patient_id) ON DELETE CASCADE,
    month_year VARCHAR(7), -- format 'YYYY-MM'
    total_consultations INT DEFAULT 0,
    total_prescriptions INT DEFAULT 0,
    total_payments DECIMAL(10, 2) DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Essential indexes for performance
CREATE INDEX idx_patients_nom_prenom ON patients(nom, prenom);
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_waiting_queue_patient_id ON waiting_queue(patient_id);
CREATE INDEX idx_waiting_queue_status ON waiting_queue(status);
CREATE INDEX idx_consultations_appointment_id ON consultations(appointment_id);
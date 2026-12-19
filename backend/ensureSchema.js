const pool = require("./db");

const clinicDateOnly = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: process.env.CLINIC_TIME_ZONE || "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

async function hasColumn(table, column) {
  const r = await pool.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
    [table, column]
  );
  return r.rowCount > 0;
}

async function ensureSchema() {
  try {
    await pool.query("SELECT 1");
  } catch (err) {
    console.error("Cannot connect to PostgreSQL. Check backend/.env");
    throw err;
  }

  await pool.query("CREATE TABLE IF NOT EXISTS users (user_id SERIAL PRIMARY KEY, username VARCHAR(64) NOT NULL UNIQUE, password_hash TEXT NOT NULL, role VARCHAR(16) NOT NULL CHECK (role IN ('admin', 'staff')), is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP NOT NULL DEFAULT NOW())");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0");
  await pool.query("CREATE TABLE IF NOT EXISTS audit_logs (audit_id BIGSERIAL PRIMARY KEY, actor_user_id INT REFERENCES users(user_id) ON DELETE SET NULL, actor_username VARCHAR(64), action VARCHAR(64) NOT NULL, entity VARCHAR(64) NOT NULL, entity_id TEXT, details JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMP NOT NULL DEFAULT NOW())");

  await pool.query("ALTER TABLE waiting_queue ADD COLUMN IF NOT EXISTS queue_date DATE");
  await pool.query("ALTER TABLE waiting_queue ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP");
  await pool.query("ALTER TABLE waiting_queue ADD COLUMN IF NOT EXISTS archive_reason VARCHAR(32)");
  await pool.query("UPDATE waiting_queue SET queue_date = $1::date WHERE queue_date IS NULL AND status = 'waiting'", [clinicDateOnly()]);
  await pool.query("UPDATE waiting_queue SET archived_at = COALESCE(archived_at, NOW()), archive_reason = COALESCE(archive_reason, 'legacy-date-unknown') WHERE queue_date IS NULL");
  await pool.query("ALTER TABLE waiting_queue ALTER COLUMN queue_date SET DEFAULT CURRENT_DATE");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_waiting_queue_day_active ON waiting_queue(queue_date, status, archived_at, queue_number)");

  if (!(await hasColumn("patients", "address")) && (await hasColumn("patients", "adresse"))) {
    await pool.query("ALTER TABLE patients RENAME COLUMN adresse TO address");
  } else if (!(await hasColumn("patients", "address"))) {
    await pool.query("ALTER TABLE patients ADD COLUMN IF NOT EXISTS address TEXT");
  }

  if (!(await hasColumn("appointments", "motif"))) {
    await pool.query("ALTER TABLE appointments ADD COLUMN IF NOT EXISTS motif TEXT");
  }
  await pool.query("ALTER TABLE appointments ADD CONSTRAINT appointments_status_check CHECK (status IN ('pending', 'confirmed', 'waiting', 'completed', 'no_show', 'cancelled')) NOT VALID").catch((err) => {
    if (err.code !== "42710") throw err;
  });

  if (!(await hasColumn("payments", "notes"))) {
    await pool.query("ALTER TABLE payments ADD COLUMN IF NOT EXISTS notes TEXT");
  }

  if (!(await hasColumn("payments", "idempotency_key"))) {
    await pool.query("ALTER TABLE payments ADD COLUMN IF NOT EXISTS idempotency_key UUID");
  }
  await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_idempotency_key ON payments(idempotency_key) WHERE idempotency_key IS NOT NULL");

  const priceColumn = await pool.query(
    "SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'consultations' AND column_name = 'price'"
  );
  if (priceColumn.rows[0]?.data_type === "integer") {
    await pool.query("ALTER TABLE consultations ALTER COLUMN price TYPE NUMERIC(10, 2) USING price::NUMERIC(10, 2)");
  }

  await pool.query("ALTER TABLE consultations ADD CONSTRAINT consultations_price_nonnegative_check CHECK (price >= 0) NOT VALID").catch((err) => {
    if (err.code !== "42710") throw err;
  });
  await pool.query("ALTER TABLE payments ADD CONSTRAINT payments_amount_positive_check CHECK (amount > 0) NOT VALID").catch((err) => {
    if (err.code !== "42710") throw err;
  });

  await pool.query("ALTER TABLE patients ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP");
  await pool.query("ALTER TABLE consultations ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity, entity_id, created_at DESC)");

  console.log("Database schema checks completed.");
}

module.exports = ensureSchema;

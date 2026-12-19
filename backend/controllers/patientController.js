const pool = require("../db");
const withTransaction = require("../withTransaction");

const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const isValidDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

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

const archiveExpiredQueueEntries = async (queryable = pool, today = clinicDateOnly()) => queryable.query(
  "UPDATE waiting_queue SET archived_at = COALESCE(archived_at, NOW()), archive_reason = COALESCE(archive_reason, 'day-ended') WHERE archived_at IS NULL AND queue_date IS NOT NULL AND queue_date < $1::date",
  [today]
);

exports.archiveExpiredQueueEntries = archiveExpiredQueueEntries;
exports.getClinicDateOnly = clinicDateOnly;

exports.updateQueueOrder = async (req, res) => {
  const ids = req.body.orderedIds;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000) {
    return res.status(400).json({ error: "orderedIds must contain between 1 and 1000 queue ids" });
  }
  const orderedIds = ids.map(Number);
  if (orderedIds.some((id) => !Number.isSafeInteger(id) || id <= 0) || new Set(orderedIds).size !== orderedIds.length) {
    return res.status(400).json({ error: "orderedIds must contain unique positive integer ids" });
  }
  const today = clinicDateOnly();

  try {
    await archiveExpiredQueueEntries(pool, today);
    await withTransaction(async (client) => {
      const updated = await client.query(
        "UPDATE waiting_queue AS queue SET queue_number = items.position FROM unnest($1::int[]) WITH ORDINALITY AS items(queue_id, position) WHERE queue.queue_id = items.queue_id AND queue.status = 'waiting' AND queue.queue_date = $2::date AND queue.archived_at IS NULL RETURNING queue.queue_id",
        [orderedIds, today]
      );
      if (updated.rowCount !== orderedIds.length) {
        const error = new Error("One or more queue ids are invalid");
        error.code = "INVALID_QUEUE_IDS";
        throw error;
      }
    });
    return res.json({ message: "Queue updated" });
  } catch (error) {
    if (error.code === "INVALID_QUEUE_IDS") return res.status(400).json({ error: error.message });
    console.error("Error updating queue order:", error);
    return res.status(500).json({ error: "Failed to update queue" });
  }
};

exports.finishPatient = async (req, res) => {
  const patientId = parseId(req.params.patientId);
  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });
  const today = clinicDateOnly();
  try {
    await archiveExpiredQueueEntries(pool, today);
    const result = await pool.query(
      "UPDATE waiting_queue SET status = 'complete' WHERE patient_id = $1 AND status = 'waiting' AND queue_date = $2::date AND archived_at IS NULL AND EXISTS (SELECT 1 FROM patients WHERE patient_id = $1 AND archived_at IS NULL) RETURNING queue_id, patient_id, status, queue_date",
      [patientId, today]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: "Patient not found in waiting queue or already completed" });
    return res.json({ message: "Patient marked as complete in the waiting queue", updatedQueue: result.rows[0] });
  } catch (error) {
    console.error("Error finishing patient:", error);
    return res.status(500).json({ message: "Server error finishing patient in queue" });
  }
};

exports.getPatientsWithConsultations = async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT patient_id, nom, prenom, telephone, dob::date::text AS dob, address FROM patients WHERE archived_at IS NULL ORDER BY patient_id"
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching patients with consultations:", error);
    return res.status(500).json({ error: "Failed to fetch patient records" });
  }
};

exports.deletePatient = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid patient id" });

  try {
    const patient = await withTransaction(async (client) => {
      const found = await client.query("SELECT patient_id FROM patients WHERE patient_id = $1 AND archived_at IS NULL FOR UPDATE", [id]);
      if (found.rowCount === 0) return null;
      const removed = await client.query("UPDATE patients SET archived_at = NOW() WHERE patient_id = $1 RETURNING patient_id, archived_at", [id]);
      await client.query("UPDATE waiting_queue SET archived_at = NOW(), archive_reason = 'patient-archived' WHERE patient_id = $1 AND archived_at IS NULL", [id]);
      return removed.rows[0];
    });
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    return res.json({ message: "Patient archived successfully", patient });
  } catch (error) {
    console.error("Error deleting patient:", error);
    return res.status(500).json({ error: "Failed to delete patient" });
  }
};

exports.addPatientToQueue = async (req, res) => {
  const body = req.body || {};
  const nom = typeof body.nom === "string" ? body.nom.trim().replace(/\s+/g, " ") : "";
  const prenom = typeof body.prenom === "string" ? body.prenom.trim().replace(/\s+/g, " ") : "";
  const dob = body.dob || null;
  const telephone = typeof body.telephone === "string" ? body.telephone.trim() || null : null;
  const normalizedPhone = telephone ? telephone.replace(/\D/g, "") || null : null;
  const address = typeof body.adresse === "string" ? body.adresse.trim() || null : null;

  if (!nom || !prenom || !dob || !telephone || !address) return res.status(400).json({ error: "Name, first name, date of birth, telephone, and address are required" });
  if (nom.length > 100 || prenom.length > 100 || telephone.length > 20 || address.length > 500) return res.status(400).json({ error: "One or more patient fields are too long" });
  if (dob && !isValidDateOnly(dob)) return res.status(400).json({ error: "Invalid date of birth" });
  const today = new Date();
  const todayDate = clinicDateOnly(today);
  if (dob > todayDate) return res.status(400).json({ error: "Date of birth cannot be in the future" });
  if (!normalizedPhone || normalizedPhone.length < 6) return res.status(400).json({ error: "Telephone number is invalid" });

  try {
    const result = await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(731902, 1)");
      await archiveExpiredQueueEntries(client, todayDate);
      const identityPredicate = [
        "(",
        "(NULLIF(regexp_replace(COALESCE(p.telephone, ''), '[^0-9]', '', 'g'), '') IS NOT NULL AND $3::text IS NOT NULL AND regexp_replace(COALESCE(p.telephone, ''), '[^0-9]', '', 'g') = $3 AND ($4::date IS NULL OR p.dob IS NULL OR p.dob = $4::date))",
        "OR ($4::date IS NOT NULL AND p.dob = $4::date AND ($3::text IS NULL OR NULLIF(regexp_replace(COALESCE(p.telephone, ''), '[^0-9]', '', 'g'), '') IS NULL OR regexp_replace(COALESCE(p.telephone, ''), '[^0-9]', '', 'g') = $3))",
        "OR (p.telephone IS NULL AND p.dob IS NULL)",
        "OR ($3::text IS NULL AND $4::date IS NULL)",
        ")"
      ].join(" ");
      const identityValues = [nom, prenom, normalizedPhone, dob];

      const duplicateQueue = await client.query(
        "SELECT wq.queue_number FROM waiting_queue wq JOIN patients p ON p.patient_id = wq.patient_id WHERE wq.status = 'waiting' AND wq.queue_date = $3::date AND wq.archived_at IS NULL AND p.archived_at IS NULL AND lower(regexp_replace(btrim(p.nom), '[[:space:]]+', ' ', 'g')) = lower($1) AND lower(regexp_replace(btrim(p.prenom), '[[:space:]]+', ' ', 'g')) = lower($2) ORDER BY wq.queue_number LIMIT 1",
        [nom, prenom, todayDate]
      );
      if (duplicateQueue.rowCount) return { duplicate: true, queueNumber: duplicateQueue.rows[0].queue_number };

      const existingPatient = await client.query(
        "SELECT p.patient_id FROM patients p WHERE p.archived_at IS NULL AND lower(btrim(p.nom)) = lower($1) AND lower(btrim(p.prenom)) = lower($2) AND " + identityPredicate + " ORDER BY CASE WHEN $3::text IS NOT NULL AND regexp_replace(COALESCE(p.telephone, ''), '[^0-9]', '', 'g') = $3 THEN 0 ELSE 1 END, CASE WHEN $4::date IS NOT NULL AND p.dob = $4::date THEN 0 ELSE 1 END, p.patient_id LIMIT 1",
        identityValues
      );

      let patientId;
      if (existingPatient.rowCount) {
        patientId = existingPatient.rows[0].patient_id;
        await client.query(
          "UPDATE patients SET telephone = COALESCE(telephone, $1), dob = COALESCE(dob, $2), address = COALESCE(address, $3) WHERE patient_id = $4",
          [telephone, dob, address, patientId]
        );
      } else {
        const created = await client.query(
          "INSERT INTO patients (nom, prenom, dob, telephone, address) VALUES ($1, $2, $3, $4, $5) RETURNING patient_id",
          [nom, prenom, dob, telephone, address]
        );
        patientId = created.rows[0].patient_id;
      }

      const next = await client.query("SELECT COALESCE(MAX(queue_number), 0) + 1 AS next_number FROM waiting_queue WHERE status = 'waiting' AND queue_date = $1::date AND archived_at IS NULL", [todayDate]);
      const queue = await client.query(
        "INSERT INTO waiting_queue (patient_id, queue_number, status, queue_date) VALUES ($1, $2, 'waiting', $3::date) RETURNING *",
        [patientId, next.rows[0].next_number, todayDate]
      );
      return { queue: queue.rows[0], queueNumber: next.rows[0].next_number };
    });

    if (result.duplicate) return res.status(409).json({ error: "Patient is already in the waiting queue", queueNumber: result.queueNumber });
    return res.status(201).json({ message: "Patient added to queue successfully", ...result });
  } catch (error) {
    console.error("Error adding patient to queue:", error);
    return res.status(500).json({ error: "Failed to add patient to queue" });
  }
};

exports.getAllPatientsInQueue = async (_req, res) => {
  const today = clinicDateOnly();
  try {
    await archiveExpiredQueueEntries(pool, today);
    const result = await pool.query(
      "SELECT wq.queue_id, wq.queue_number, wq.status, wq.queue_date::date::text AS queue_date, p.patient_id, p.nom, p.prenom, p.dob::date::text AS dob, p.telephone, p.address FROM waiting_queue wq JOIN patients p ON wq.patient_id = p.patient_id WHERE wq.status = 'waiting' AND wq.queue_date = $1::date AND wq.archived_at IS NULL AND p.archived_at IS NULL ORDER BY wq.queue_number ASC",
      [today]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching patients in queue:", error);
    return res.status(500).json({ error: "Failed to fetch waiting patients" });
  }
};

exports.getWaitingRoomArchive = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT wq.queue_id, wq.queue_number, wq.status, wq.queue_date::date::text AS queue_date, wq.archived_at, wq.archive_reason, p.patient_id, p.nom, p.prenom, p.dob::date::text AS dob, p.telephone, p.address FROM waiting_queue wq JOIN patients p ON wq.patient_id = p.patient_id WHERE wq.archived_at IS NOT NULL OR wq.status = 'complete' ORDER BY wq.queue_date DESC NULLS LAST, wq.queue_number ASC, p.patient_id ASC"
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching waiting-room archive:", error.message);
    return res.status(500).json({ error: "Failed to fetch waiting-room archive" });
  }
};

exports.deletePatientFromQueue = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid queue id" });
  const today = clinicDateOnly();
  try {
    await archiveExpiredQueueEntries(pool, today);
    const result = await pool.query("UPDATE waiting_queue SET archived_at = NOW(), archive_reason = 'removed' WHERE queue_id = $1 AND queue_date = $2::date AND status = 'waiting' AND archived_at IS NULL RETURNING queue_id", [id, today]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Patient not found in queue" });
    return res.json({ message: "Patient moved to the waiting-room archive" });
  } catch (error) {
    console.error("Error removing patient from queue:", error);
    return res.status(500).json({ error: "Failed to remove patient from queue" });
  }
};

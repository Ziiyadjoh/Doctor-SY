const pool = require("../db");

const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const isDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const historyEvents = `
  SELECT a.appointment_id AS event_id, 'appointment'::text AS event_type,
         a.appointment_date::date::text AS event_date, a.status,
         COALESCE(a.motif, '') AS service,
         p.patient_id, p.nom, p.prenom, p.telephone
  FROM appointments a
  JOIN patients p ON p.patient_id = a.patient_id
  WHERE p.archived_at IS NULL AND a.appointment_date::date = $1::date
  UNION ALL
  SELECT c.consultation_id AS event_id, 'visit'::text AS event_type,
         c.consultation_date::date::text AS event_date, 'visited'::text AS status,
         ''::text AS service,
         p.patient_id, p.nom, p.prenom, p.telephone
  FROM consultations c
  JOIN patients p ON p.patient_id = c.patient_id
  WHERE p.archived_at IS NULL AND c.archived_at IS NULL AND c.consultation_date::date = $1::date
`;

const patientHistoryEvents = `
  SELECT a.appointment_id AS event_id, 'appointment'::text AS event_type,
         a.appointment_date::date::text AS event_date, a.status,
         COALESCE(a.motif, '') AS service
  FROM appointments a
  JOIN patients p ON p.patient_id = a.patient_id
  WHERE p.patient_id = $1 AND p.archived_at IS NULL
  UNION ALL
  SELECT c.consultation_id AS event_id, 'visit'::text AS event_type,
         c.consultation_date::date::text AS event_date, 'visited'::text AS status,
         ''::text AS service
  FROM consultations c
  JOIN patients p ON p.patient_id = c.patient_id
  WHERE p.patient_id = $1 AND p.archived_at IS NULL AND c.archived_at IS NULL
  ORDER BY event_date DESC, event_type, event_id
`;

exports.getDayHistory = async (req, res) => {
  const date = req.query?.date;
  if (!isDateOnly(date)) return res.status(400).json({ error: "A valid history date (YYYY-MM-DD) is required" });

  try {
    const result = await pool.query(`${historyEvents} ORDER BY event_date DESC, nom, prenom, event_type, event_id`, [date]);
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching daily patient history:", error.message);
    return res.status(500).json({ error: "Failed to fetch daily patient history" });
  }
};

exports.getPatientHistory = async (req, res) => {
  const patientId = parseId(req.params.id);
  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });

  try {
    const patientResult = await pool.query(
      "SELECT patient_id, nom, prenom, telephone FROM patients WHERE patient_id = $1 AND archived_at IS NULL",
      [patientId]
    );
    if (!patientResult.rowCount) return res.status(404).json({ error: "Patient not found" });
    const result = await pool.query(patientHistoryEvents, [patientId]);
    return res.json({ patient: patientResult.rows[0], events: result.rows });
  } catch (error) {
    console.error("Error fetching patient history:", error.message);
    return res.status(500).json({ error: "Failed to fetch patient history" });
  }
};

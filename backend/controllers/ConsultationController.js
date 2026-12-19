const pool = require("../db");
const withTransaction = require("../withTransaction");

const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const parsePrice = (value) => {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return cents <= 9999999999n ? `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}` : null;
};

exports.addConsultation = async (req, res) => {
  const body = req.body || {};
  const patientId = parseId(body.patients_id || body.patient_id);
  const price = parsePrice(body.price);
  if (!patientId) return res.status(400).json({ error: "A valid patient id is required" });
  if (price === null) return res.status(400).json({ error: "Price must be non-negative and have no more than two decimal places" });

  for (const [field, value] of [["description", body.description], ["notes", body.notes], ["treatment", body.treatment]]) {
    if (value != null && (typeof value !== "string" || value.length > 10000)) {
      return res.status(400).json({ error: `${field} must be text no longer than 10000 characters` });
    }
  }

  try {
    const patient = await pool.query("SELECT patient_id FROM patients WHERE patient_id = $1 AND archived_at IS NULL", [patientId]);
    if (!patient.rowCount) return res.status(404).json({ error: "Patient not found" });
    const result = await pool.query(
      "INSERT INTO consultations (patient_id, notes, diagnosis, treatment, price) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [patientId, body.notes || null, body.description || null, body.treatment || null, price]
    );
    return res.status(201).json({ message: "Consultation created successfully", consultation: result.rows[0] });
  } catch (error) {
    console.error("Error adding consultation:", error);
    return res.status(500).json({ error: "Failed to add consultation" });
  }
};

exports.getConsultationsByPatient = async (req, res) => {
  const patientId = parseId(req.params.patientId);
  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });
  try {
    const result = await pool.query(
      "SELECT c.*, SUM(c.price) OVER () AS balance_due_total, p.nom AS patient_nom, p.prenom AS patient_prenom, p.dob::date::text AS patient_dob, p.telephone, p.address FROM consultations c JOIN patients p ON c.patient_id = p.patient_id WHERE c.patient_id = $1 AND p.archived_at IS NULL AND c.archived_at IS NULL ORDER BY c.consultation_date DESC",
      [patientId]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching consultations:", error);
    return res.status(500).json({ error: "Failed to fetch consultations" });
  }
};

exports.deleteConsultation = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid consultation id" });
  try {
    const result = await withTransaction(async (client) => {
      const consultation = await client.query("SELECT consultation_id, price FROM consultations WHERE consultation_id = $1 AND archived_at IS NULL FOR UPDATE", [id]);
      if (!consultation.rowCount) return { notFound: true };
      if (Number(consultation.rows[0].price) > 0) return { hasBalance: true };
      await client.query("UPDATE consultations SET archived_at = NOW() WHERE consultation_id = $1", [id]);
      return { archived: true };
    });
    if (result.notFound) return res.status(404).json({ error: "Consultation not found" });
    if (result.hasBalance) return res.status(409).json({ error: "A consultation with an outstanding balance cannot be archived" });
    return res.json({ message: "Consultation archived" });
  } catch (error) {
    console.error("Error deleting consultation:", error);
    return res.status(500).json({ error: "Failed to delete consultation" });
  }
};

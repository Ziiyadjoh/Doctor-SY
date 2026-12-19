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

const getClinicDateOnly = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: process.env.CLINIC_TIME_ZONE || "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

exports.addAppointment = async (req, res) => {
  const body = req.body || {};
  const nom = typeof body.nom === "string" ? body.nom.trim() : "";
  const prenom = typeof body.prenom === "string" ? body.prenom.trim() : "";
  const telephone = typeof body.telephone === "string" ? body.telephone.trim() || null : null;
  const normalizedPhone = telephone ? telephone.replace(/\D/g, "") : null;
  const dob = body.dob || null;
  const dateRdv = body.date_rdv;
  const motif = typeof body.motif === "string" ? body.motif.trim() || null : null;

  if (!nom || !prenom || !dateRdv || !dob || !telephone || !motif) {
    return res.status(400).json({ error: "Name, first name, date of birth, telephone, service, and appointment date are required" });
  }
  if (nom.length > 100 || prenom.length > 100 || telephone.length > 20 || motif.length > 500) return res.status(400).json({ error: "One or more appointment fields are too long" });
  if (!isValidDateOnly(dateRdv)) {
    return res.status(400).json({ error: "Invalid appointment date" });
  }
  const today = getClinicDateOnly();
  if (dateRdv < today) return res.status(400).json({ error: "Appointment cannot be booked in the past" });
  if (dob && !isValidDateOnly(dob)) {
    return res.status(400).json({ error: "Invalid date of birth" });
  }
  if (dob > today) return res.status(400).json({ error: "Date of birth cannot be in the future" });
  if (telephone.replace(/\D/g, "").length < 6) return res.status(400).json({ error: "Telephone number is invalid" });

  try {
    const appointment = await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(731902, 2)");
      const existing = await client.query(
        "SELECT patient_id FROM patients WHERE archived_at IS NULL AND lower(btrim(nom)) = lower($1) AND lower(btrim(prenom)) = lower($2) AND NULLIF(regexp_replace(COALESCE(telephone, ''), '[^0-9]', '', 'g'), '') IS NOT DISTINCT FROM $3 AND dob IS NOT DISTINCT FROM $4::date ORDER BY patient_id LIMIT 1 FOR UPDATE",
        [nom, prenom, normalizedPhone, dob]
      );
      let patientId;
      if (existing.rowCount) {
        patientId = existing.rows[0].patient_id;
      } else {
        const insertedPatient = await client.query(
          "INSERT INTO patients (nom, prenom, dob, telephone) VALUES ($1, $2, $3, $4) RETURNING patient_id",
          [nom, prenom, dob, telephone]
        );
        patientId = insertedPatient.rows[0].patient_id;
      }

      const duplicate = await client.query(
        "SELECT appointment_id FROM appointments WHERE patient_id = $1 AND appointment_date::date = $2::date AND status NOT IN ('cancelled', 'no_show') LIMIT 1",
        [patientId, dateRdv]
      );
      if (duplicate.rowCount) return { duplicate: true };

      const insertedAppointment = await client.query(
        "INSERT INTO appointments (patient_id, appointment_date, status, motif) VALUES ($1, $2, $3, $4) RETURNING appointment_id, appointment_date::date::text AS appointment_date, status, motif, patient_id",
        [patientId, dateRdv, "pending", motif]
      );
      return { patientId, appointment: insertedAppointment.rows[0] };
    });

    if (appointment.duplicate) return res.status(409).json({ error: "This patient already has an appointment on that date" });
    return res.status(201).json({ message: "Appointment created successfully", appointment: appointment.appointment, patient_id: appointment.patientId });
  } catch (error) {
    console.error("Error adding appointment:", error);
    return res.status(500).json({ error: "Failed to add appointment" });
  }
};

exports.getAllAppointments = async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT a.appointment_id, a.appointment_date::date::text AS appointment_date, a.status, COALESCE(a.motif, a.status) AS motif, p.patient_id, p.nom, p.prenom, p.dob::date::text AS dob, p.telephone FROM appointments a JOIN patients p ON a.patient_id = p.patient_id WHERE p.archived_at IS NULL AND a.status <> 'cancelled' ORDER BY a.appointment_date ASC"
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching appointments:", error);
    return res.status(500).json({ error: "Failed to fetch appointments" });
  }
};

exports.getAppointmentsArchive = async (_req, res) => {
  try {
    const today = getClinicDateOnly();
    const result = await pool.query(
      "SELECT a.appointment_id, a.appointment_date::date::text AS appointment_date, a.status, COALESCE(a.motif, a.status) AS motif, p.patient_id, p.nom, p.prenom, p.dob::date::text AS dob, p.telephone FROM appointments a JOIN patients p ON a.patient_id = p.patient_id WHERE a.appointment_date::date < $1::date OR a.status IN ('completed', 'no_show', 'cancelled') ORDER BY a.appointment_date DESC, a.appointment_id DESC",
      [today]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Error fetching appointments archive:", error);
    return res.status(500).json({ error: "Failed to fetch appointments archive" });
  }
};

exports.getClinicDateOnly = getClinicDateOnly;

exports.deleteAppointment = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid appointment id" });
  try {
    const result = await pool.query("UPDATE appointments SET status = 'cancelled' WHERE appointment_id = $1 AND status IN ('pending', 'confirmed', 'waiting') RETURNING appointment_id", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Appointment not found or cannot be cancelled in its current state" });
    return res.json({ message: "Appointment cancelled" });
  } catch (error) {
    console.error("Error deleting appointment:", error);
    return res.status(500).json({ error: "Failed to delete appointment" });
  }
};

const allowedTransitions = {
  pending: ["confirmed", "no_show", "cancelled"],
  confirmed: ["waiting", "no_show", "cancelled"],
  waiting: ["completed", "no_show", "cancelled"],
  completed: [],
  no_show: [],
  cancelled: [],
};

exports.updateAppointmentStatus = async (req, res) => {
  const id = parseId(req.params.id);
  const nextStatus = req.body?.status;
  if (!id) return res.status(400).json({ error: "Invalid appointment id" });
  if (!Object.hasOwn(allowedTransitions, nextStatus)) return res.status(400).json({ error: "Invalid appointment status" });

  try {
    const result = await withTransaction(async (client) => {
      const current = await client.query("SELECT appointment_id, status FROM appointments WHERE appointment_id = $1 FOR UPDATE", [id]);
      if (!current.rowCount) return { notFound: true };
      if (!allowedTransitions[current.rows[0].status]?.includes(nextStatus)) return { invalidTransition: true, currentStatus: current.rows[0].status };
      const updated = await client.query("UPDATE appointments SET status = $1 WHERE appointment_id = $2 RETURNING appointment_id, status", [nextStatus, id]);
      return { appointment: updated.rows[0] };
    });
    if (result.notFound) return res.status(404).json({ error: "Appointment not found" });
    if (result.invalidTransition) return res.status(409).json({ error: `Cannot move appointment from ${result.currentStatus} to ${nextStatus}` });
    return res.json({ message: "Appointment status updated", appointment: result.appointment });
  } catch (error) {
    console.error("Error updating appointment status:", error);
    return res.status(500).json({ error: "Failed to update appointment status" });
  }
};

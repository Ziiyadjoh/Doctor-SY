const pool = require("../db");
const withTransaction = require("../withTransaction");

const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const parseAmountCents = (value) => {
  const amount = typeof value === "number" ? String(value) : value;
  if (typeof amount !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return cents > 0n && cents <= 9999999999n ? cents : null;
};

const centsToAmount = (cents) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;

const addVersement = async (req, res) => {
  const patientId = parseId(req.params.id);
  const body = req.body || {};
  const amountCents = parseAmountCents(body.amount);
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";

  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });
  if (amountCents === null) return res.status(400).json({ error: "Enter a positive amount with no more than two decimal places" });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    return res.status(400).json({ error: "A valid payment request key is required" });
  }

  try {
    const result = await withTransaction(async (client) => {
      const patient = await client.query("SELECT patient_id FROM patients WHERE patient_id = $1 AND archived_at IS NULL FOR UPDATE", [patientId]);
      if (patient.rowCount === 0) return { notFound: true };

      const priorPayment = await client.query(
        "SELECT * FROM payments WHERE idempotency_key = $1",
        [idempotencyKey]
      );
      if (priorPayment.rowCount) {
        if (
          Number(priorPayment.rows[0].patient_id) !== patientId ||
          parseAmountCents(priorPayment.rows[0].amount) !== amountCents
        ) return { keyConflict: true };
        return { payment: priorPayment.rows[0], duplicate: true };
      }

      const consultations = await client.query(
        "SELECT consultation_id, price FROM consultations WHERE patient_id = $1 AND price > 0 ORDER BY consultation_date ASC, consultation_id ASC FOR UPDATE",
        [patientId]
      );

      let balanceCents = consultations.rows.reduce((sum, consultation) => {
        const [whole, fraction = ""] = String(consultation.price).split(".");
        return sum + BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0").slice(0, 2));
      }, 0n);
      if (amountCents > balanceCents) return { exceedsBalance: true, balance: centsToAmount(balanceCents) };

      let remaining = amountCents;
      for (const consultation of consultations.rows) {
        if (remaining <= 0n) break;
        const [whole, fraction = ""] = String(consultation.price).split(".");
        const consultationCents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0").slice(0, 2));
        const deduction = consultationCents < remaining ? consultationCents : remaining;
        await client.query(
          "UPDATE consultations SET price = price - $1 WHERE consultation_id = $2",
          [centsToAmount(deduction), consultation.consultation_id]
        );
        remaining -= deduction;
      }

      const paymentResult = await client.query(
        "INSERT INTO payments (patient_id, amount, payment_date, idempotency_key) VALUES ($1, $2, NOW(), $3) RETURNING *",
        [patientId, centsToAmount(amountCents), idempotencyKey]
      );

      return { payment: paymentResult.rows[0] };
    });

    if (result.notFound) return res.status(404).json({ error: "Patient not found" });
    if (result.keyConflict) return res.status(409).json({ error: "Payment request key was already used for a different payment request" });
    if (result.exceedsBalance) return res.status(409).json({ error: "Payment exceeds the remaining balance", balance: result.balance });
    return res.status(result.duplicate ? 200 : 201).json({ message: result.duplicate ? "Payment was already recorded" : "Payment recorded", payment: result.payment });
  } catch (error) {
    if (error.code === "23505" && error.constraint === "idx_payments_idempotency_key") {
      return res.status(409).json({ error: "Payment request was already recorded" });
    }
    console.error("Error recording payment:", error);
    return res.status(500).json({ error: "Failed to record payment" });
  }
};

const getPaymentsByPatient = async (req, res) => {
  const patientId = parseId(req.params.id);
  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });

  try {
    const payments = await pool.query(
      "SELECT * FROM payments WHERE patient_id = $1 ORDER BY payment_date DESC",
      [patientId]
    );
    return res.json(payments.rows);
  } catch (error) {
    console.error("Error fetching payments:", error);
    return res.status(500).json({ error: "Failed to fetch payments" });
  }
};

const getPatientBillingSummary = async (req, res) => {
  const patientId = parseId(req.params.id);
  if (!patientId) return res.status(400).json({ error: "Invalid patient id" });

  try {
    const patient = await pool.query(
      "SELECT patient_id, nom, prenom, telephone FROM patients WHERE patient_id = $1 AND archived_at IS NULL",
      [patientId]
    );
    if (!patient.rowCount) return res.status(404).json({ error: "Patient not found" });

    const [balance, payments] = await Promise.all([
      pool.query(
        "SELECT COALESCE(SUM(price), 0)::text AS balance_due FROM consultations WHERE patient_id = $1 AND archived_at IS NULL",
        [patientId]
      ),
      pool.query(
        "SELECT payment_id, amount, payment_date, notes FROM payments WHERE patient_id = $1 ORDER BY payment_date DESC, payment_id DESC",
        [patientId]
      ),
    ]);

    return res.json({
      patient: patient.rows[0],
      balanceDue: balance.rows[0].balance_due,
      payments: payments.rows,
    });
  } catch (error) {
    console.error("Error fetching patient billing summary:", error);
    return res.status(500).json({ error: "Failed to fetch patient billing summary" });
  }
};

module.exports = { addVersement, getPaymentsByPatient, getPatientBillingSummary };

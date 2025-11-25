const pool = require('../db');
const addVersement = async (req, res) => {
  const patientId = req.params.id;
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  try {
    await pool.query("BEGIN");

    // Insert into payments table
    const insertPaymentQuery = `
      INSERT INTO payments (patient_id, amount, payment_date)
      VALUES ($1, $2, NOW())
      RETURNING *
    `;
    const paymentResult = await pool.query(insertPaymentQuery, [patientId, amount]);

    // Deduct from consultations price
    const consultationsRes = await pool.query(
      "SELECT consultation_id, price FROM consultations WHERE patient_id=$1 AND price > 0 ORDER BY consultation_date ASC",
      [patientId]
    );

    let remaining = amount;
    for (const consult of consultationsRes.rows) {
      if (remaining <= 0) break;
      const deduct = Math.min(consult.price, remaining);
      await pool.query(
        "UPDATE consultations SET price = price - $1 WHERE consultation_id = $2",
        [deduct, consult.consultation_id]
      );
      remaining -= deduct;
    }

    await pool.query("COMMIT");

    res.json({ message: "Versement added and total price updated", payment: paymentResult.rows[0] });
  } catch (err) {
    await pool.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};


const getPaymentsByPatient = async (req, res) => {
  const { id } = req.params;
  console.log('Fetching payments for patient ID:', id);
  try {
    const payments = await pool.query(
      'SELECT * FROM payments WHERE patient_id = $1 ORDER BY payment_date DESC',
      [id]
    );
    res.json(payments.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

module.exports = { addVersement, getPaymentsByPatient };
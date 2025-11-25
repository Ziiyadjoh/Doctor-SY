const pool = require('../db');
exports.addConsultation = async (req, res) => {
  try {
    const { nom, prenom, age, description, notes, price, patients_id, treatment } = req.body;

    // Validate required fields
    if (!nom || !prenom || !age || !patients_id) {
      return res.status(400).json({ error: 'Missing required fields: nom, prenom, age, patients_id' });
    }

    // Insert consultation directly
    const insertConsultation = await pool.query(
      `INSERT INTO consultations (patient_id, notes, diagnosis, treatment, price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [patients_id, notes, description, treatment, price]
    );
    

    res.status(201).json({
      message: 'Consultation created successfully',
      consultation: insertConsultation.rows[0]
    });

  } catch (error) {
    console.error('Error adding consultation:', error);
    res.status(500).json({ error: 'Failed to add consultation', details: error.message });
  }
};




// Get consultations by patient ID
// controllers/ConsultationController.js
exports.getConsultationsByPatient = async (req, res) => {
  const { patientId } = req.params;

  try {
    const result = await pool.query(
      `SELECT c.*, 
              p.nom AS patient_nom, 
              p.prenom AS patient_prenom, 
              p.dob AS patient_dob, 
              p.telephone, 
              p.address
       FROM consultations c
       JOIN patients p ON c.patient_id = p.patient_id
       WHERE c.patient_id = $1
       ORDER BY c.consultation_date DESC`,
      [patientId]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching consultations with patient info:", error);
    res.status(500).json({ error: "Failed to fetch consultations", details: error.message });
  }
};






exports.deleteConsultation = async (req, res) => {
  const { id } = req.params; // consultation_id

  try {
    // Step 1: Get consultation details to store in history
    const consultResult = await pool.query(
      `SELECT patient_id, notes, diagnosis, treatment 
       FROM consultations 
       WHERE consultation_id = $1`,
      [id]
    );

    if (consultResult.rows.length === 0) {
      return res.status(404).json({ error: "Consultation not found" });
    }

    const consultation = consultResult.rows[0];

    // Step 2: Insert into history table
    await pool.query(
      `INSERT INTO history (patient_id, consultation_id, description)
       VALUES ($1, $2, $3)`,
      [consultation.patient_id, id, `Deleted Consultation - Notes: ${consultation.notes || ""}, Diagnosis: ${consultation.diagnosis || ""}, Treatment: ${consultation.treatment || ""}`]
    );

    // Step 3: Delete from consultations table
    await pool.query(
      `DELETE FROM consultations WHERE consultation_id = $1`,
      [id]
    );

    res.status(200).json({ message: "Consultation deleted and added to history" });

  } catch (err) {
    console.error("Error deleting consultation:", err);
    res.status(500).json({ error: "Failed to delete consultation", details: err.message });
  }
};











// controllers/ConsultationController.js
// Add consultation with patient verification

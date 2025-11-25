// // controllers/patientController.js
const pool = require('../db');




// const updateQueueOrder = async (req, res) => {
//   const { orderedIds } = req.body; // array of queue_ids
//   try {
//     for (let i = 0; i < orderedIds.length; i++) {
//       await db.query(
//         "UPDATE waiting_queue SET queue_number = $1 WHERE queue_id = $2",
//         [i + 1, orderedIds[i]]
//       );
//     }
//     res.status(200).json({ message: "Queue updated!" });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: err.message });
//   }
// };






exports.finishPatient = async (req, res) => {
  const { patientId } = req.params;

  try {
    // Update status in the waiting_queue table
    const result = await pool.query(
      "UPDATE waiting_queue SET status = 'complete' WHERE patient_id = $1 AND status = 'waiting' RETURNING *",
      [patientId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Patient not found in waiting queue or already completed" });
    }

    res.json({ message: "Patient marked as complete in the waiting queue", updatedQueue: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error finishing patient in queue" });
  }
};




exports.getPatientsWithConsultations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.patient_id, 
        p.nom, 
        p.prenom, 
        p.telephone,
        p.dob,
        p.address,
        json_agg(
          json_build_object(
            'consultation_id', c.consultation_id,
            'diagnosis', c.diagnosis,
            'treatment', c.treatment,
            'price', c.price,
            'consultation_date', c.consultation_date
          ) ORDER BY c.consultation_date DESC
        ) AS consultations
      FROM patients p
      LEFT JOIN consultations c ON p.patient_id = c.patient_id
      GROUP BY p.patient_id, p.nom, p.prenom, p.telephone, p.dob, p.address
      ORDER BY p.patient_id;
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching patients with consultations:", err);
    res.status(500).json({ error: "Server error" });
  }
};


exports.deletePatient = async (req, res) => {
  const { id } = req.params;

  try {
    // First, delete consultations related to the patient (to avoid FK constraint errors)
    await pool.query("DELETE FROM consultations WHERE patient_id = $1", [id]);

    // Then, delete the patient
    const result = await pool.query("DELETE FROM patients WHERE patient_id = $1 RETURNING *", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "❌ Patient not found" });
    }

    res.json({ message: "✅ Patient deleted successfully", patient: result.rows[0] });
  } catch (err) {
    console.error("Error deleting patient:", err);
    res.status(500).json({ error: "Server error" });
  }
};







exports.addPatientToQueue = async (req, res) => {
  try {
    const { nom, prenom,dob,telephone,adresse } = req.body;

    if (!nom || !prenom) {
      return res.status(400).json({ error: 'Missing nom or prenom' });
    }

    // Check if patient exists by nom and prenom
    let patientCheck = await pool.query(
      'SELECT * FROM patients WHERE nom = $1 AND prenom = $2',
      [nom, prenom]
    );

    let patient_id;
    if (patientCheck.rows.length === 0) {
      // Add patient if not exists
      const insertPatient = await pool.query(
        'INSERT INTO patients (nom, prenom,dob,telephone,address) VALUES ($1, $2,$3,$4,$5) RETURNING patient_id',
        [nom, prenom,dob,telephone,adresse]
      );
      patient_id = insertPatient.rows[0].patient_id;
    } else {
      patient_id = patientCheck.rows[0].patient_id;
    }
    
    // Check if already in queue
    const existingQueue = await pool.query(
      'SELECT * FROM waiting_queue WHERE patient_id = $1 AND status = $2',
      [patient_id, 'waiting']
    );
    
    if (existingQueue.rows.length > 0) {
      return res.status(400).json({ 
        error: 'Patient already in waiting queue',
        queueNumber: existingQueue.rows[0].queue_number
      });
    }
    
    // Get next queue number
    const queueNumberResult = await pool.query(
      'SELECT COALESCE(MAX(queue_number), 0) + 1 as next_number FROM waiting_queue WHERE status = $1',
      ['waiting']
    );
    
    const nextQueueNumber = queueNumberResult.rows[0].next_number;
    
    // Add to queue
    const result = await pool.query(
      `INSERT INTO waiting_queue (patient_id, queue_number, status) 
       VALUES ($1, $2, $3) RETURNING *`,
      [patient_id, nextQueueNumber, 'waiting']
    );
    
    res.status(201).json({
      message: 'Patient added to queue successfully',
      queue: result.rows[0],
      queueNumber: nextQueueNumber
    });
    
  } catch (error) {
    console.error('Error adding patient to queue:', error);
    res.status(500).json({ error: 'Failed to add patient to queue' });
  }
};
// Get all patients in waiting queue
exports.getAllPatientsInQueue = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        wq.queue_id,
        wq.queue_number,
        wq.status,
        p.patient_id,
        p.nom,
        p.prenom,
        p.dob,
        p.telephone,
        p.address
      FROM waiting_queue wq
      JOIN patients p ON wq.patient_id = p.patient_id
      WHERE wq.status = 'waiting'
      ORDER BY wq.queue_number ASC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching patients in queue:', error);
    res.status(500).json({ error: 'Failed to fetch patients in queue' });
  }
};

exports.deletePatientFromQueue = async (req, res) => {
  try {
    console.log('Deleting patient from queue with ID:', req.params.id);
    const { id } = req.params; // This should be the queue_id
    console.log('Queue ID to delete:', id);
    
    const result = await pool.query(
      'DELETE FROM waiting_queue WHERE queue_id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found in queue' });
    }
    
    res.json({ message: 'Patient removed from queue successfully' });
  } catch (error) {
    console.error('Error deleting patient from queue:', error);
    res.status(500).json({ error: 'Failed to remove patient from queue' });
  }
};
// // Get all patients
// exports.getAllPatients = async (req, res) => {
//   try {
//     const result = await pool.query('SELECT * FROM patients ORDER BY patient_id ASC');
//     res.json(result.rows);
//   } catch (error) {
//     console.error('Error fetching patients:', error);
//     res.status(500).json({ error: 'Failed to fetch patients' });
//   }
// };

// // Add patient
// exports.addPatient = async (req, res) => {
//   try {
//     const { nom, prenom, dob, telephone, address } = req.body;
    
//     // Validate required fields
//     if (!nom || !prenom) {
//       return res.status(400).json({ 
//         error: 'Missing required fields: nom, prenom' 
//       });
//     }
    
//     const result = await pool.query(
//       `INSERT INTO patients (nom, prenom, dob, telephone, address) 
//        VALUES ($1, $2, $3, $4, $5) RETURNING *`,
//       [nom, prenom, dob || null, telephone, address || null]
//     );
    
//     res.status(201).json({
//       message: 'Patient created successfully',
//       patient: result.rows[0]
//     });
//   } catch (error) {
//     console.error('Error adding patient:', error);
//     res.status(500).json({ error: 'Failed to add patient' });
//   }
// };

// // Update patient
// exports.updatePatient = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { nom, prenom, dob, telephone, address } = req.body;
    
//     const result = await pool.query(
//       `UPDATE patients 
//        SET nom = $1, prenom = $2, dob = $3, telephone = $4, address = $5
//        WHERE patient_id = $6 RETURNING *`,
//       [nom, prenom, dob, telephone, address, id]
//     );
    
//     if (result.rows.length === 0) {
//       return res.status(404).json({ error: 'Patient not found' });
//     }
    
//     res.json({
//       message: 'Patient updated successfully',
//       patient: result.rows[0]
//     });
//   } catch (error) {
//     console.error('Error updating patient:', error);
//     res.status(500).json({ error: 'Failed to update patient' });
//   }
// };

// // Delete patient
// exports.deletePatient = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     const result = await pool.query(
//       'DELETE FROM patients WHERE patient_id = $1 RETURNING *',
//       [id]
//     );
    
//     if (result.rows.length === 0) {
//       return res.status(404).json({ error: 'Patient not found' });
//     }
    
//     res.json({ message: 'Patient deleted successfully' });
//   } catch (error) {
//     console.error('Error deleting patient:', error);
//     res.status(500).json({ error: 'Failed to delete patient' });
//   }
// };

// // Search patients
// exports.searchPatients = async (req, res) => {
//   try {
//     const { query } = req.params;
    
//     const result = await pool.query(`
//       SELECT * FROM patients 
//       WHERE LOWER(nom) LIKE LOWER($1) 
//          OR LOWER(prenom) LIKE LOWER($1) 
//          OR telephone LIKE $1
//       ORDER BY nom, prenom
//     `, [`%${query}%`]);
    
//     res.json(result.rows);
//   } catch (error) {
//     console.error('Error searching patients:', error);
//     res.status(500).json({ error: 'Failed to search patients' });
//   }
// };

// // Get patient by ID
// exports.getPatientById = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     const result = await pool.query(
//       'SELECT * FROM patients WHERE patient_id = $1',
//       [id]
//     );
    
//     if (result.rows.length === 0) {
//       return res.status(404).json({ error: 'Patient not found' });
//     }
    
//     res.json(result.rows[0]);
//   } catch (error) {
//     console.error('Error fetching patient:', error);
//     res.status(500).json({ error: 'Failed to fetch patient' });
//   }
// };
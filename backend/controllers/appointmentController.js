// Add appointment with patient verification
const pool = require('../db');
exports.addAppointment = async (req, res) => {
  try {
    const { nom, prenom, telephone, dob, date_rdv, duree_prevue, statut,motif  } = req.body;
    console.log('Received data:', { nom, prenom, telephone, dob, date_rdv, duree_prevue, statut });
    // Validate required fields
    if (!nom || !prenom || !date_rdv) {
      return res.status(400).json({ error: 'Missing required fields: nom, prenom, date_rdv' });
    }
    
    // Debug: Log the data being processed
    console.log('Processing patient data:', { nom, prenom, telephone, dob });
    
    
    
    
    
    // Check if patient exists
    let patientResult = await pool.query(
      'SELECT * FROM patients WHERE nom = $1 AND prenom = $2 AND telephone = $3 AND dob = $4',
      [nom, prenom, telephone, dob]
    );
    console.log('Patient lookup result:');
    let patient_id;
    if (patientResult.rows.length > 0) {
      // Patient exists
      patient_id = patientResult.rows[0].patient_id;
      console.log('Found existing patient with ID:', patient_id);
    } else {
    //   Add patient
      console.log('Creating new patient...');
      const insertPatient = await pool.query(
        'INSERT INTO patients (nom, prenom, dob, telephone) VALUES ($1, $2, $3, $4) RETURNING patient_id',
        [nom, prenom, dob, telephone]
      );
      patient_id = insertPatient.rows[0].patient_id;
      console.log('Created new patient with ID:', patient_id);
    }
    
    // Add appointment
    console.log('Creating appointment...');
    const insertAppointment = await pool.query(
      'INSERT INTO appointments (patient_id, appointment_date, status) VALUES ($1, $2, $3) RETURNING *',
      [patient_id, date_rdv, motif ]
    );
    
    res.status(201).json({
      message: 'Appointment created successfully',
      appointment: insertAppointment.rows[0],
      patient_id
    });
    
  } catch (error) {
    console.error('Error adding appointment:', error);
    res.status(500).json({ error: 'Failed to add appointment', details: error.message });
  }
};
// controllers/appointmentController.js

// Get all appointments
exports.getAllAppointments = async (req, res) => {
  try {
    const result = await pool.query(`
     SELECT 
    a.appointment_id,
    a.appointment_date,
    a.status,
    p.patient_id,
    p.nom,
    p.prenom,
    p.dob,
    p.telephone
FROM appointments a
JOIN patients p ON a.patient_id = p.patient_id
ORDER BY a.appointment_date ASC;

    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
};



// Update appointment
// exports.updateAppointment = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { name_Patient, date_rdv, duree_prevue, statut, motif } = req.body;
    
//     const result = await pool.query(
//       `UPDATE rendez_vous 
//        SET name_Patient = $1, date_rdv = $2, duree_prevue = $3, statut = $4, motif = $5, updated_at = CURRENT_TIMESTAMP
//        WHERE id_rdv = $6 RETURNING *`,
//       [name_Patient, date_rdv, duree_prevue, statut, motif, id]
//     );
    
//     if (result.rows.length === 0) {
//       return res.status(404).json({ error: 'Appointment not found' });
//     }
    
//     res.json(result.rows[0]);
//   } catch (error) {
//     console.error('Error updating appointment:', error);
//     res.status(500).json({ error: 'Failed to update appointment' });
//   }
// };

// Delete appointment
exports.deleteAppointment = async (req, res) => {
  try {
    console.log('Deleting appointment with ID:', req.params.id);
    const { id } = req.params;
    
    const result = await pool.query(
      'DELETE FROM appointments WHERE appointment_id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    console.error('Error deleting appointment:', error);
    res.status(500).json({ error: 'Failed to delete appointment' });
  }
};

// // Get appointments by date
// exports.getAppointmentsByDate = async (req, res) => {
//   try {
//     const { date } = req.params;
    
//     const result = await pool.query(`
//       SELECT * FROM rendez_vous 
//       WHERE DATE(date_rdv) = $1
//       ORDER BY date_rdv ASC
//     `, [date]);
    
//     res.json(result.rows);
//   } catch (error) {
//     console.error('Error fetching appointments by date:', error);
//     res.status(500).json({ error: 'Failed to fetch appointments' });
//   }
// };
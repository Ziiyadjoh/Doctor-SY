
const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");

// Removed invalid ES6 import
const app = express();
app.use(express.json());
app.use(cors());


app.use(cors({ origin: "*" })); 


if (!process.argv.includes("--backend")) {
  console.log("Backend started without --backend flag. Exiting to avoid loop.");
  process.exit(0);
}

// DB connection
const pool = new Pool({
  user: "postgres",
  // host: "localhost", 
  host: '192.168.137.1', // PC1's hotspot IP (not the external one!)
  database: "perle",
  password: "newpassword",
  port: 5432,
});

// pool is now imported directly in controllers

// Import controllers
const appointmentController = require('./controllers/appointmentController');
const patientController = require('./controllers/patientController');
const { addAppointment } = require('./controllers/appointmentController');
const { getAllAppointments } = require('./controllers/appointmentController');
const { deleteAppointment } = require('./controllers/appointmentController');
const { deletePatientFromQueue } = require('./controllers/patientController');
const { updateQueueOrder } = require('./controllers/patientController');
const { addConsultation } = require("./controllers/ConsultationController");
  const { getConsultationsByPatient } = require("./controllers/ConsultationController");
const { deleteConsultation } = require("./controllers/ConsultationController");
const { addVersement } = require("./controllers/PaymentController");
const { getPaymentsByPatient } = require("./controllers/PaymentController");
const {finishPatient} = require('./controllers/patientController');
const {getPatientsWithConsultations} = require('./controllers/patientController');
const { deletePatient } = require("./controllers/patientController");

// Middleware
app.use(express.json());


// Routes
// app.get("/patients", async (req, res) => {
//   const result = await pool.query("SELECT * FROM patients ORDER BY id ASC");
//   res.json(result.rows);
// });

// Removed duplicate /patients POST route


// Add patient route
// app.post("/patients", patientController.addPatient);

// Add appointment route
// app.post("/appointments", appointmentController.addAppointment);
app.post('/appointments', (req, res) => {
  console.log('Received appointment data:', req.body);
  
  // Call the addAppointment function
  addAppointment(req, res);
});
app.get('/allappointments', (req, res) => {
  
  // Call the addAppointment function
  getAllAppointments(req, res);
});
app.get('/AllWaitingPatients', (req, res) => {
  
  // Call the addAppointment function
  patientController.getAllPatientsInQueue(req, res);
});
app.delete('/deleteappointments/:id', (req, res) => {
  // console.log('Received delete request for appointment ID:', req.params.id);
  
  // Call the deleteAppointment function
  deleteAppointment(req, res);
});
app.delete('/deletewaitingpatients/:id', (req, res) => {
  console.log('Received delete request for patient ID:', req.params.id);
  patientController.deletePatientFromQueue(req, res);
});

// app.delete('/appointments/:id', deleteAppointment);
app.post('/addToWaitingQeue', (req, res) => {
  console.log('Received appointment data:', req.body);
  
  // Call the addAppointment function
  patientController.addPatientToQueue(req, res);
});
// app.post('/updateQueueOrder', (req, res) => {
//   console.log('Received appointment data:', req.body);
  
//   // Call the addAppointment function
//   patientController.updateQueueOrder(req, res);
// });
// Example Node.js/Express
// Node.js / Express example






// ROUTES FOR CONSULTATIONS
app.post('/AddConsultation', (req, res) => {
  console.log('Received appointment data:', req.body);
  addConsultation(req, res);
});

app.get('/consultations/patient/:patientId', (req, res) => {
  // console.log('Fetching consultations for patient ID:', req.params.patientId);
  // Call the getConsultationsByPatient function
  getConsultationsByPatient(req, res);
});

app.delete('/consultations/:id', (req, res) => {
  console.log('Received delete request for consultation ID:', req.params.id);         
  // Call the deleteConsultation function
  deleteConsultation(req, res);
});
// End ROUTES FOR CONSULTATIONS   

app.post('/patients/:id/versement', addVersement);

app.get('/payments/patient/:id', (req, res) => {
  // console.log('Fetching payments for patient ID:', req.params.id);
  // Call the getPaymentsByPatient function
  getPaymentsByPatient(req, res);
});

app.put('/patients/:patientId/finish', finishPatient);

app.get('/patientsWithConsultations', (req, res) => {
  console.log('Fetching patients with consultations');
  // Call the getPaymentsByPatient function
  getPatientsWithConsultations(req, res);
});
app.delete('/patients/:id', (req, res) => {
  console.log('Received delete request for patient ID:', req.params.id);
  patientController.deletePatient(req, res);
});




app.listen(5000, () => console.log("Backend running on port 5000"));

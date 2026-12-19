const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cron = require("node-cron");
const pool = require("./db");
const { authenticate, requireRole } = require("./middleware/auth");
const authController = require("./controllers/AuthController");
const { updateAppointmentStatus } = require("./controllers/appointmentController");
const historyController = require("./controllers/HistoryController");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
app.locals.authEnforced = process.env.NODE_ENV === "production" || process.env.AUTH_ENFORCED !== "false";

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000", "null"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

const patientController = require("./controllers/patientController");
const {
  addAppointment,
  getAllAppointments,
  getAppointmentsArchive,
  deleteAppointment,
} = require("./controllers/appointmentController");
const {
  addConsultation,
  getConsultationsByPatient,
  deleteConsultation,
} = require("./controllers/ConsultationController");
const { addVersement, getPaymentsByPatient, getPatientBillingSummary } = require("./controllers/PaymentController");

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), authController.login);
app.use(authenticate);

app.use((req, res, next) => {
  const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
  const isSensitiveRead = req.method === "GET" && ["/patientsWithConsultations", "/patients/", "/AllWaitingPatients", "/waiting-room/archive", "/allappointments", "/appointments/archive", "/consultations/patient/", "/payments/patient/", "/history/", "/admin/users", "/admin/audit-logs"].some((path) => req.path.startsWith(path));
  if (!isWrite && !isSensitiveRead) return next();
  res.once("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 300) return;
    const entity = req.path.startsWith("/history/") ? "patient_history" : req.path.startsWith("/waiting-room/archive") || req.path.startsWith("/AllWaitingPatients") || req.path.startsWith("/deletewaitingpatients") || req.path.startsWith("/addToWaiting") ? "waiting_queue" : req.path.endsWith("/billing") || req.path.includes("/versement") || req.path.startsWith("/payments/") ? "payment" : req.path.startsWith("/patients") ? "patient" : req.path.startsWith("/consultations") || req.path.startsWith("/AddConsultation") ? "consultation" : req.path.startsWith("/appointments") || req.path.startsWith("/allappointments") || req.path.startsWith("/deleteappointments") ? "appointment" : req.path.startsWith("/admin/users") ? "user" : "system";
    const entityId = req.path.match(/\/(\d+)(?:\/|$)/)?.[1] || null;
    pool.query(
      "INSERT INTO audit_logs (actor_user_id, actor_username, action, entity, entity_id, details) VALUES ($1, $2, $3, $4, $5, $6)",
      [req.user?.userId || null, req.user?.username || null, isWrite ? `${req.method.toLowerCase()} ${req.path}` : "read", entity, entityId, JSON.stringify({ status: res.statusCode })]
    ).catch((error) => console.error("Audit log write failed:", error.message));
  });
  return next();
});

app.get("/auth/me", (req, res) => res.json({ user: req.user || null }));
app.get("/history/day", requireRole("admin", "staff"), historyController.getDayHistory);
app.get("/history/patient/:id", requireRole("admin", "staff"), historyController.getPatientHistory);
app.post("/auth/logout", authController.logout);
app.get("/admin/users", requireRole("admin"), authController.listUsers);
app.post("/admin/users", requireRole("admin"), authController.createUser);
app.patch("/admin/users/:userId/active", requireRole("admin"), authController.setUserActive);
app.get("/admin/audit-logs", requireRole("admin"), authController.listAuditLogs);

app.post("/appointments", requireRole("admin", "staff"), addAppointment);
app.get("/appointments/archive", requireRole("admin", "staff"), getAppointmentsArchive);
app.get("/allappointments", requireRole("admin", "staff"), getAllAppointments);
app.delete("/deleteappointments/:id", requireRole("admin", "staff"), deleteAppointment);
app.put("/appointments/:id/status", requireRole("admin", "staff"), updateAppointmentStatus);

app.get("/AllWaitingPatients", requireRole("admin", "staff"), patientController.getAllPatientsInQueue);
app.get("/waiting-room/archive", requireRole("admin", "staff"), patientController.getWaitingRoomArchive);
app.delete("/deletewaitingpatients/:id", requireRole("admin", "staff"), patientController.deletePatientFromQueue);
app.post("/addToWaitingQeue", requireRole("admin", "staff"), patientController.addPatientToQueue);
app.post("/updateQueueOrder", requireRole("admin", "staff"), patientController.updateQueueOrder);
app.put("/patients/:patientId/finish", requireRole("admin"), patientController.finishPatient);
app.get("/patientsWithConsultations", requireRole("admin", "staff"), patientController.getPatientsWithConsultations);
app.delete("/patients/:id", requireRole("admin", "staff"), patientController.deletePatient);

app.post("/AddConsultation", requireRole("admin"), addConsultation);
app.get("/consultations/patient/:patientId", requireRole("admin"), getConsultationsByPatient);
app.delete("/consultations/:id", requireRole("admin"), deleteConsultation);

app.post("/patients/:id/versement", requireRole("admin", "staff"), addVersement);
app.get("/patients/:id/billing", requireRole("admin", "staff"), getPatientBillingSummary);
app.get("/payments/patient/:id", requireRole("admin", "staff"), getPaymentsByPatient);

app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status === 413 ? 413 : err instanceof SyntaxError && err.status === 400 ? 400 : 500;
  console.error("Request failed:", err.message);
  const message = status === 413 ? "Request body too large" : status === 400 ? "Invalid JSON body" : "Server error";
  return res.status(status).json({ error: message });
});

const ensureSchema = require("./ensureSchema");
module.exports = app;

if (require.main === module) {
  if (!process.argv.includes("--backend")) {
    console.log("Backend started without --backend flag. Exiting to avoid loop.");
    process.exit(0);
  }

  ensureSchema()
    .then(async () => {
      await patientController.archiveExpiredQueueEntries().catch((error) => console.error("Could not archive previous waiting-room days:", error.message));
      cron.schedule("0 0 * * *", () => {
        patientController.archiveExpiredQueueEntries().catch((error) => console.error("Could not archive previous waiting-room days:", error.message));
      }, { timezone: process.env.CLINIC_TIME_ZONE || "Africa/Algiers" });
      app.listen(PORT, "127.0.0.1", () => console.log(`Backend running on 127.0.0.1:${PORT}`));
    })
    .catch(async (err) => {
      console.error("Backend startup aborted because the database is unavailable:", err.message);
      await pool.end().catch(() => {});
      process.exitCode = 1;
    });
}

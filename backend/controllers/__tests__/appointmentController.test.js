let mockCurrentStatus = "pending";
let mockDuplicateExists = false;
const mockClient = { query: jest.fn() };

jest.mock("../../db", () => ({ query: jest.fn() }));
jest.mock("../../withTransaction", () => jest.fn((work) => work(mockClient)));

const pool = require("../../db");
const { addAppointment, getAllAppointments, getAppointmentsArchive, deleteAppointment, updateAppointmentStatus, getClinicDateOnly } = require("../appointmentController");

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

beforeEach(() => {
  mockCurrentStatus = "pending";
  mockDuplicateExists = false;
  mockClient.query.mockImplementation(async (sql) => {
    if (sql.includes("SELECT patient_id FROM patients")) return { rowCount: 1, rows: [{ patient_id: 5 }] };
    if (sql.includes("SELECT appointment_id FROM appointments WHERE patient_id")) return { rowCount: mockDuplicateExists ? 1 : 0, rows: mockDuplicateExists ? [{ appointment_id: 9 }] : [] };
    if (sql.includes("INSERT INTO appointments")) return { rowCount: 1, rows: [{ appointment_id: 10 }] };
    if (sql.includes("SELECT appointment_id, status FROM appointments")) return { rowCount: 1, rows: [{ appointment_id: 10, status: mockCurrentStatus }] };
    if (sql.includes("UPDATE appointments SET status")) return { rowCount: 1, rows: [{ appointment_id: 10, status: "confirmed" }] };
    return { rowCount: 0, rows: [] };
  });
});

test("rejects past appointment dates at the backend", async () => {
  const yesterday = new Date(`${getClinicDateOnly()}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const date = yesterday.toISOString().slice(0, 10);
  const req = { body: { nom: "Test", prenom: "Patient", date_rdv: date, dob: "2000-01-01", telephone: "1234567890", motif: "Consultation" } };
  const res = makeResponse();
  await addAppointment(req, res);
  expect(res.statusCode).toBe(400);
});

test("accepts a valid clinic date and inserts the date-only UI payload", async () => {
  const date = getClinicDateOnly();
  const req = { body: { nom: "Test", prenom: "Patient", date_rdv: date, dob: "2000-01-01", telephone: "1234567890", motif: "Consultation" } };
  const res = makeResponse();
  await addAppointment(req, res);
  expect(res.statusCode).toBe(201);
  const insert = mockClient.query.mock.calls.find(([sql]) => sql.includes("INSERT INTO appointments"));
  expect(insert[1]).toEqual([5, date, "pending", "Consultation"]);
});

test("rejects impossible date-only appointment values", async () => {
  const req = { body: { nom: "Test", prenom: "Patient", date_rdv: "2026-02-30", dob: "2000-01-01", telephone: "1234567890", motif: "Consultation" } };
  const res = makeResponse();
  await addAppointment(req, res);
  expect(res.statusCode).toBe(400);
  expect(res.body).toEqual({ error: "Invalid appointment date" });
});

test("rejects a second appointment for the same patient on the same date", async () => {
  mockDuplicateExists = true;
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const req = { body: { nom: "Test", prenom: "Patient", date_rdv: date, dob: "2000-01-01", telephone: "1234567890", motif: "Consultation" } };
  const res = makeResponse();
  await addAppointment(req, res);
  expect(res.statusCode).toBe(409);
  expect(res.body.error).toMatch(/already has an appointment/i);
});

test("allows pending to confirmed and rejects transitions out of completed", async () => {
  const req = { params: { id: "10" }, body: { status: "confirmed" } };
  const success = makeResponse();
  await updateAppointmentStatus(req, success);
  expect(success.statusCode).toBe(200);

  mockCurrentStatus = "completed";
  const invalid = makeResponse();
  await updateAppointmentStatus({ ...req, body: { status: "cancelled" } }, invalid);
  expect(invalid.statusCode).toBe(409);
});

test("allows a pending appointment to be marked as no-show", async () => {
  const response = makeResponse();
  await updateAppointmentStatus({ params: { id: "10" }, body: { status: "no_show" } }, response);
  expect(response.statusCode).toBe(200);
  expect(mockClient.query).toHaveBeenCalledWith(
    "UPDATE appointments SET status = $1 WHERE appointment_id = $2 RETURNING appointment_id, status",
    ["no_show", 10]
  );
});

test("GET returns appointment dates as stable date-only strings", async () => {
  pool.query.mockResolvedValue({ rows: [{ appointment_id: 10, appointment_date: "2026-12-18", status: "pending" }] });
  const res = makeResponse();
  await getAllAppointments({}, res);
  expect(pool.query.mock.calls[0][0]).toContain("a.appointment_date::date::text AS appointment_date");
  expect(res.body[0].appointment_date).toBe("2026-12-18");
});

test("GET archive returns past and terminal appointments with their visit dates", async () => {
  pool.query.mockResolvedValue({ rows: [
    { appointment_id: 10, appointment_date: "2026-12-17", status: "no_show" },
    { appointment_id: 11, appointment_date: "2026-12-16", status: "completed" },
  ] });
  const res = makeResponse();
  await getAppointmentsArchive({}, res);
  expect(res.statusCode).toBe(200);
  const [sql, values] = pool.query.mock.calls.at(-1);
  expect(sql).toContain("a.appointment_date::date < $1::date OR a.status IN ('completed', 'no_show', 'cancelled')");
  expect(sql).toContain("ORDER BY a.appointment_date DESC");
  expect(values).toEqual([getClinicDateOnly()]);
  expect(res.body[0].appointment_date).toBe("2026-12-17");
});

test("DELETE cancels a pending appointment without deleting its record", async () => {
  pool.query.mockResolvedValue({ rowCount: 1, rows: [{ appointment_id: 10 }] });
  const res = makeResponse();
  await deleteAppointment({ params: { id: "10" } }, res);
  expect(res.statusCode).toBe(200);
  expect(pool.query.mock.calls.at(-1)[0]).toContain("UPDATE appointments SET status = 'cancelled'");
  expect(pool.query.mock.calls.at(-1)[0]).not.toMatch(/^\s*DELETE/i);
});

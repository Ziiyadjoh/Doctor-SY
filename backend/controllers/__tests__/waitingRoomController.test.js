const mockClient = { query: jest.fn() };
jest.mock("../../db", () => ({ query: jest.fn() }));
jest.mock("../../withTransaction", () => jest.fn((work) => work(mockClient)));

const pool = require("../../db");
const {
  addPatientToQueue,
  deletePatient,
  deletePatientFromQueue,
  finishPatient,
  getAllPatientsInQueue,
  getWaitingRoomArchive,
  getClinicDateOnly,
} = require("../patientController");

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

beforeEach(() => {
  pool.query.mockReset();
  mockClient.query.mockReset();
});

test("archives expired queue days and only returns today's waiting patients", async () => {
  pool.query.mockResolvedValueOnce({ rowCount: 3, rows: [] }).mockResolvedValueOnce({ rows: [{ queue_id: 7, status: "waiting", queue_date: getClinicDateOnly() }] });
  const response = makeResponse();
  await getAllPatientsInQueue({}, response);

  expect(pool.query.mock.calls[0][0]).toContain("queue_date < $1::date");
  expect(pool.query.mock.calls[1][0]).toContain("queue_date = $1::date AND wq.archived_at IS NULL");
  expect(pool.query.mock.calls[1][1]).toEqual([getClinicDateOnly()]);
  expect(response.body).toEqual([{ queue_id: 7, status: "waiting", queue_date: getClinicDateOnly() }]);
});

test("returns archive entries from every day, including legacy entries with unknown dates", async () => {
  pool.query.mockResolvedValue({ rows: [
    { queue_id: 8, status: "complete", queue_date: getClinicDateOnly() },
    { queue_id: 9, status: "waiting", queue_date: null, archive_reason: "legacy-date-unknown" },
  ] });
  const response = makeResponse();
  await getWaitingRoomArchive({}, response);
  expect(response.statusCode).toBe(200);
  expect(pool.query.mock.calls[0][0]).toContain("wq.archived_at IS NOT NULL OR wq.status = 'complete'");
  expect(pool.query.mock.calls[0][0]).toContain("ORDER BY wq.queue_date DESC NULLS LAST");
  expect(pool.query.mock.calls[0]).toHaveLength(1);
  expect(response.body).toHaveLength(2);
  expect(response.body[0].status).toBe("complete");
});

test("archives a removed queue entry instead of deleting its history", async () => {
  pool.query.mockResolvedValueOnce({ rowCount: 0, rows: [] }).mockResolvedValueOnce({ rowCount: 1, rows: [{ queue_id: 7 }] });
  const response = makeResponse();
  await deletePatientFromQueue({ params: { id: "7" } }, response);
  const removal = pool.query.mock.calls[1];
  expect(removal[0]).toContain("UPDATE waiting_queue SET archived_at = NOW(), archive_reason = 'removed'");
  expect(removal[0]).not.toMatch(/^\s*DELETE/i);
  expect(removal[1]).toEqual([7, getClinicDateOnly()]);
  expect(response.statusCode).toBe(200);
});

test("archives a patient's active queue entries when the patient record is archived", async () => {
  mockClient.query.mockImplementation(async (sql) => {
    if (sql.includes("SELECT patient_id FROM patients")) return { rowCount: 1, rows: [{ patient_id: 4 }] };
    if (sql.includes("UPDATE patients SET archived_at")) return { rowCount: 1, rows: [{ patient_id: 4, archived_at: "now" }] };
    if (sql.includes("UPDATE waiting_queue SET archived_at = NOW(), archive_reason = 'patient-archived'")) return { rowCount: 1, rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });

  const response = makeResponse();
  await deletePatient({ params: { id: "4" } }, response);

  expect(mockClient.query).toHaveBeenCalledWith(
    "UPDATE waiting_queue SET archived_at = NOW(), archive_reason = 'patient-archived' WHERE patient_id = $1 AND archived_at IS NULL",
    [4]
  );
  expect(response.statusCode).toBe(200);
});

test("adds new patients to today's queue with a date-only value", async () => {
  mockClient.query.mockImplementation(async (sql, values = []) => {
    if (sql.includes("SELECT pg_advisory_xact_lock")) return { rowCount: 1, rows: [] };
    if (sql.includes("UPDATE waiting_queue SET archived_at")) return { rowCount: 0, rows: [] };
    if (sql.includes("SELECT wq.queue_number")) return { rowCount: 0, rows: [] };
    if (sql.includes("SELECT p.patient_id FROM patients")) return { rowCount: 1, rows: [{ patient_id: 4 }] };
    if (sql.includes("UPDATE patients SET telephone")) return { rowCount: 1, rows: [] };
    if (sql.includes("SELECT COALESCE(MAX(queue_number)")) return { rowCount: 1, rows: [{ next_number: 2 }] };
    if (sql.includes("INSERT INTO waiting_queue")) return { rowCount: 1, rows: [{ queue_id: 7, queue_date: values[2], status: "waiting" }] };
    throw new Error(`Unexpected query: ${sql}`);
  });

  const response = makeResponse();
  await addPatientToQueue({ body: { nom: "Test", prenom: "Patient", dob: "1990-01-01", telephone: "0555123456", adresse: "Test address" } }, response);
  const insert = mockClient.query.mock.calls.find(([sql]) => sql.includes("INSERT INTO waiting_queue"));
  expect(insert[0]).toContain("queue_date");
  expect(insert[1]).toEqual([4, 2, getClinicDateOnly()]);
  expect(response.statusCode).toBe(201);
});

test("only finishes a patient from today's queue", async () => {
  pool.query.mockResolvedValueOnce({ rowCount: 0, rows: [] }).mockResolvedValueOnce({ rowCount: 1, rows: [{ queue_id: 7, patient_id: 4, status: "complete" }] });
  const response = makeResponse();
  await finishPatient({ params: { patientId: "4" } }, response);
  expect(pool.query.mock.calls[1][0]).toContain("queue_date = $2::date AND archived_at IS NULL");
  expect(pool.query.mock.calls[1][1]).toEqual([4, getClinicDateOnly()]);
  expect(response.statusCode).toBe(200);
});

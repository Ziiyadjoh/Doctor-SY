jest.mock("../../db", () => ({ query: jest.fn() }));

const pool = require("../../db");
const { getDayHistory, getPatientHistory } = require("../HistoryController");

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

beforeEach(() => pool.query.mockReset());

test("rejects invalid day-history dates before querying", async () => {
  const response = makeResponse();
  await getDayHistory({ query: { date: "2026-02-30" } }, response);
  expect(response.statusCode).toBe(400);
  expect(response.body).toEqual({ error: "A valid history date (YYYY-MM-DD) is required" });
  expect(pool.query).not.toHaveBeenCalled();
});

test("returns only operational appointment and visit data for a selected day", async () => {
  const rows = [{ patient_id: 3, event_type: "visit", event_date: "2026-12-18", status: "visited", service: "" }];
  pool.query.mockResolvedValue({ rows });
  const response = makeResponse();
  await getDayHistory({ query: { date: "2026-12-18" } }, response);
  const sql = pool.query.mock.calls[0][0];
  expect(sql).toContain("a.appointment_date::date::text AS event_date");
  expect(sql).toContain("c.consultation_date::date::text AS event_date");
  expect(sql).not.toMatch(/diagnosis|treatment|notes|price/i);
  expect(pool.query.mock.calls[0][1]).toEqual(["2026-12-18"]);
  expect(response.statusCode).toBe(200);
  expect(response.body).toEqual(rows);
});

test("validates patient ids and returns 404 for missing patient histories", async () => {
  const invalidResponse = makeResponse();
  await getPatientHistory({ params: { id: "0" } }, invalidResponse);
  expect(invalidResponse.statusCode).toBe(400);
  expect(pool.query).not.toHaveBeenCalled();

  pool.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });
  const missingResponse = makeResponse();
  await getPatientHistory({ params: { id: "55" } }, missingResponse);
  expect(missingResponse.statusCode).toBe(404);
  expect(missingResponse.body).toEqual({ error: "Patient not found" });
});

test("returns a patient's date-groupable history without clinical fields", async () => {
  pool.query
    .mockResolvedValueOnce({ rowCount: 1, rows: [{ patient_id: 4, nom: "Example", prenom: "Patient", telephone: "0555000004" }] })
    .mockResolvedValueOnce({ rows: [{ event_id: 6, event_type: "appointment", event_date: "2026-12-18", status: "confirmed", service: "Consultation" }] });
  const response = makeResponse();
  await getPatientHistory({ params: { id: "4" } }, response);
  expect(response.statusCode).toBe(200);
  expect(response.body.patient.patient_id).toBe(4);
  expect(response.body.events[0].event_date).toBe("2026-12-18");
  expect(response.body.events[0]).not.toHaveProperty("diagnosis");
  expect(pool.query.mock.calls[1][0]).toContain("ORDER BY event_date DESC");
});

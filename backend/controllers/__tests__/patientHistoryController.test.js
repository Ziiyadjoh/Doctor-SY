jest.mock("../../db", () => ({ query: jest.fn() }));

const pool = require("../../db");
const { getPatientsWithConsultations } = require("../patientController");

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test("patient history directory includes active patients without requiring consultations", async () => {
  pool.query.mockResolvedValue({ rows: [{ patient_id: 7, nom: "Test", prenom: "Patient" }] });
  const response = makeResponse();
  await getPatientsWithConsultations({}, response);

  expect(pool.query.mock.calls[0][0]).toContain("FROM patients WHERE archived_at IS NULL");
  expect(pool.query.mock.calls[0][0]).not.toMatch(/JOIN\s+consultations/i);
  expect(response.statusCode).toBe(200);
  expect(response.body).toEqual([{ patient_id: 7, nom: "Test", prenom: "Patient" }]);
});

test("patient history directory returns a stable error response when the database fails", async () => {
  const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  pool.query.mockRejectedValue(new Error("database unavailable"));
  const response = makeResponse();
  await getPatientsWithConsultations({}, response);

  expect(response.statusCode).toBe(500);
  expect(response.body).toEqual({ error: "Failed to fetch patient records" });
  errorSpy.mockRestore();
});

process.env.NODE_ENV = "test";
process.env.AUTH_ENFORCED = "true";
process.env.AUTH_JWT_SECRET = "test-only-secret-with-more-than-32-characters";

jest.mock("../db", () => ({ query: jest.fn() }));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const pool = require("../db");
const app = require("../app");

const tokenFor = (role) => jwt.sign({ userId: 7, username: "qa-user", role, tokenVersion: 0 }, process.env.AUTH_JWT_SECRET, { expiresIn: "1h" });

describe("backend role access control", () => {
  beforeEach(() => {
    pool.query.mockResolvedValue({ rowCount: 1, rows: [{ user_id: 7, username: "qa-user", role: "staff", is_active: true, token_version: 0 }] });
  });

  test("rejects logged-out requests with 401", async () => {
    await request(app).get("/consultations/patient/3").expect(401);
  });

  test("requires a session to read the appointment archive", async () => {
    await request(app).get("/appointments/archive").expect(401);
  });

  test("rejects staff access to clinical consultations with 403", async () => {
    await request(app)
      .get("/consultations/patient/3")
      .set("Authorization", `Bearer ${tokenFor("staff")}`)
      .expect(403);
  });

  test("rejects malformed or expired tokens with 401", async () => {
    await request(app).get("/patientsWithConsultations").set("Authorization", "Bearer invalid").expect(401);
  });

  test("invalidates a token after its account version changes", async () => {
    pool.query.mockResolvedValue({ rowCount: 1, rows: [{ user_id: 7, username: "qa-user", role: "staff", is_active: true, token_version: 1 }] });
    await request(app).get("/patientsWithConsultations").set("Authorization", `Bearer ${tokenFor("staff")}`).expect(401);
  });

  test("allows staff to access patient-facing records", async () => {
    await request(app).get("/patientsWithConsultations").set("Authorization", `Bearer ${tokenFor("staff")}`).expect(200);
  });

  test("allows staff to access the operational daily and patient history endpoints", async () => {
    await request(app).get("/history/day?date=2026-12-18").set("Authorization", `Bearer ${tokenFor("staff")}`).expect(200);
    await request(app).get("/history/patient/3").set("Authorization", `Bearer ${tokenFor("staff")}`).expect(200);
  });

  test("allows staff to read the appointment archive", async () => {
    await request(app).get("/appointments/archive").set("Authorization", `Bearer ${tokenFor("staff")}`).expect(200);
  });

  test("accepts a valid admin session for the session endpoint", async () => {
    pool.query.mockResolvedValue({ rowCount: 1, rows: [{ user_id: 7, username: "qa-user", role: "admin", is_active: true, token_version: 0 }] });
    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .expect(200);
    expect(response.body.user).toMatchObject({ userId: 7, username: "qa-user", role: "admin" });
  });
});

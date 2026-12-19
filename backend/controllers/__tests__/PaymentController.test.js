const mockPayments = new Map();
let mockBalanceCents = 200000n;
let mockPatientExists = true;

jest.mock("../../db", () => ({ query: jest.fn() }));
jest.mock("../../withTransaction", () => jest.fn((work) => work({
  query: jest.fn(async (sql, values = []) => {
    if (sql.includes("SELECT patient_id FROM patients")) {
      return { rowCount: mockPatientExists ? 1 : 0, rows: mockPatientExists ? [{ patient_id: 1 }] : [] };
    }
    if (sql.includes("SELECT * FROM payments WHERE idempotency_key")) {
      const payment = mockPayments.get(values[0]);
      return { rowCount: payment ? 1 : 0, rows: payment ? [payment] : [] };
    }
    if (sql.includes("SELECT consultation_id, price FROM consultations")) {
      return { rowCount: mockBalanceCents > 0n ? 1 : 0, rows: mockBalanceCents > 0n ? [{ consultation_id: 1, price: `${mockBalanceCents / 100n}.${String(mockBalanceCents % 100n).padStart(2, "0")}` }] : [] };
    }
    if (sql.includes("UPDATE consultations SET price")) {
      const [deduction] = values;
      const [whole, fraction] = deduction.split(".");
      mockBalanceCents -= BigInt(whole) * 100n + BigInt(fraction);
      return { rowCount: 1, rows: [] };
    }
    if (sql.includes("INSERT INTO payments")) {
      const [patient_id, amount, idempotency_key] = values;
      const payment = { patient_id, amount, idempotency_key };
      mockPayments.set(idempotency_key, payment);
      return { rowCount: 1, rows: [payment] };
    }
    throw new Error(`Unexpected query: ${sql}`);
  }),
})));

const { addVersement } = require("../PaymentController");

const makeRequest = (amount, idempotencyKey = "123e4567-e89b-42d3-a456-426614174000") => ({
  params: { id: "1" },
  body: { amount, idempotencyKey },
});

const invoke = async (req) => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await addVersement(req, res);
  return res;
};

describe("payment balance boundaries", () => {
  beforeEach(() => {
    mockPayments.clear();
    mockBalanceCents = 200000n;
    mockPatientExists = true;
  });

  test.each([
    ["1999", 201, "1.00"],
    ["2000", 201, "0.00"],
    ["2001", 409, "2000.00"],
    ["0", 400, "20.00"],
    ["-100", 400, "20.00"],
    ["1.001", 400, "20.00"],
  ])("amount %s on a 2000 balance returns %i", async (amount, expectedStatus, expectedBalance) => {
    const response = await invoke(makeRequest(amount));
    expect(response.statusCode).toBe(expectedStatus);
    if (amount === "2001") expect(response.body.balance).toBe(expectedBalance);
    if (expectedStatus === 201) expect(mockPayments.size).toBe(1);
    else expect(mockPayments.size).toBe(0);
  });

  test("replaying the same request key does not record or deduct twice", async () => {
    const request = makeRequest("30.00");
    expect((await invoke(request)).statusCode).toBe(201);
    expect((await invoke(request)).statusCode).toBe(200);
    expect(mockPayments.size).toBe(1);
    expect(mockBalanceCents).toBe(197000n);
  });

  test("rejects a request key reused for another patient", async () => {
    mockPayments.set("123e4567-e89b-42d3-a456-426614174000", { patient_id: 2, amount: "30.00" });
    const response = await invoke(makeRequest("30.00"));
    expect(response.statusCode).toBe(409);
    expect(mockBalanceCents).toBe(200000n);
  });

  test("rejects a request key reused for a different amount", async () => {
    const first = makeRequest("30.00");
    expect((await invoke(first)).statusCode).toBe(201);

    const changedAmount = await invoke(makeRequest("35.00"));
    expect(changedAmount.statusCode).toBe(409);
    expect(mockBalanceCents).toBe(197000n);
    expect(mockPayments.size).toBe(1);
  });
});

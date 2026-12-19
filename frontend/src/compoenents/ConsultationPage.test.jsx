import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ConsultationPage from "./ConsultationPage";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

test("shows the server balance error when a payment exceeds the remaining balance", async () => {
  api.get.mockResolvedValue({ data: [{ consultation_id: 1, patient_nom: "Test", patient_prenom: "Patient", patient_dob: null, consultation_date: "2026-01-01", price: "2000.00", balance_due_total: "2000.00" }] });
  api.post.mockRejectedValue({ response: { status: 409, data: { error: "Payment exceeds the remaining balance" } } });

  render(<MemoryRouter><ConsultationPage patientId="1" /></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText("Add a payment"), { target: { value: "2001" } });
  fireEvent.click(screen.getByRole("button", { name: "Add payment" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Payment exceeds the remaining balance");
  expect(api.post).toHaveBeenCalledWith("/patients/1/versement", expect.objectContaining({ amount: "2001", idempotencyKey: expect.any(String) }));
});

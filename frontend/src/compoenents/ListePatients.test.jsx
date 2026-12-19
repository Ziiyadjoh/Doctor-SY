import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "../api";
import { formatDateOnly } from "../utils/date";
import ListePatients from "./ListePatients";

jest.mock("../api", () => ({ get: jest.fn(), delete: jest.fn() }));
jest.mock("./ConfirmWindow", () => ({ open, onConfirm, onCancel }) => open ? (
  <div>
    <button type="button" onClick={onConfirm}>Confirmer</button>
    <button type="button" onClick={onCancel}>Annuler</button>
  </div>
) : null);
jest.mock("./FormulePatient", () => () => null);
jest.mock("react-router-dom", () => ({ useNavigate: () => jest.fn() }), { virtual: true });

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: [{ queue_id: 3, patient_id: 8, queue_number: 1, nom: "Patient", prenom: "Test" }] });
});

test("loads today's queue and shows each archived patient's arrival day", async () => {
  const archiveEntry = { queue_id: 4, patient_id: 9, queue_number: 2, queue_date: "2026-12-17", status: "waiting", archive_reason: "day-ended", nom: "Archived", prenom: "Patient" };
  api.get.mockResolvedValueOnce({ data: [{ queue_id: 3, patient_id: 8, queue_number: 1, nom: "Patient", prenom: "Test" }] });
  api.get.mockResolvedValueOnce({ data: [archiveEntry] });
  render(<ListePatients onClose={jest.fn()} />);

  expect(await screen.findByText("Patient")).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/AllWaitingPatients");

  fireEvent.click(screen.getByRole("button", { name: "Archive" }));
  expect(await screen.findByText("Archived")).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`${formatDateOnly(archiveEntry.queue_date)} · waiting`))).toBeInTheDocument();
  expect(api.get).toHaveBeenLastCalledWith("/waiting-room/archive");
});

test("shows loading failures and archives a queue entry through the soft-remove endpoint", async () => {
  api.get.mockRejectedValueOnce({ response: { data: { error: "Queue unavailable" } } });
  render(<ListePatients onClose={jest.fn()} onUpdateCount={jest.fn()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Queue unavailable");

  api.get.mockResolvedValueOnce({ data: [{ queue_id: 3, patient_id: 8, queue_number: 1, nom: "Patient", prenom: "Test" }] });
  fireEvent.click(screen.getByRole("button", { name: "Archive" }));
  await waitFor(() => expect(api.get).toHaveBeenLastCalledWith("/waiting-room/archive"));
  fireEvent.click(screen.getByRole("button", { name: "Aujourd’hui" }));
  fireEvent.click(await screen.findByRole("button", { name: "Archive Patient Test" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/deletewaitingpatients/3"));
});

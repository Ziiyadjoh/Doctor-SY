import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import api from "../api";
import { formatDateOnly } from "../utils/date";
import PatientVisitHistoryPage from "./PatientVisitHistoryPage";

jest.mock("../api", () => ({ get: jest.fn() }));

beforeEach(() => api.get.mockReset());

test("groups a patient's appointment and visit history by day without clinical notes", async () => {
  api.get.mockResolvedValue({ data: {
    patient: { patient_id: 4, nom: "Example", prenom: "Patient", telephone: "0555000004" },
    events: [
      { event_id: 5, event_type: "visit", event_date: "2026-12-18", status: "visited", service: "" },
      { event_id: 6, event_type: "appointment", event_date: "2026-12-17", status: "confirmed", service: "Consultation" },
    ],
  } });
  render(
    <MemoryRouter initialEntries={["/history/patient/4"]}>
      <Routes><Route path="/history/patient/:id" element={<PatientVisitHistoryPage />} /></Routes>
    </MemoryRouter>
  );

  expect(await screen.findByRole("heading", { name: "Example Patient" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: formatDateOnly("2026-12-18") })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: formatDateOnly("2026-12-17") })).toBeInTheDocument();
  expect(screen.getByText("Visit recorded")).toBeInTheDocument();
  expect(screen.getByText("Appointment · confirmed · Consultation")).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/history/patient/4");
  expect(screen.queryByText(/diagnosis|treatment|notes/i)).not.toBeInTheDocument();
});

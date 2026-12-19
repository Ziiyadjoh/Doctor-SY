import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import api from "../api";
import { formatDateInputValue } from "../utils/date";
import PatientHistoryPage from "./PatientHistoryPage";

jest.mock("../api", () => ({ get: jest.fn() }));

const Location = () => <output data-testid="current-path">{useLocation().pathname}</output>;
const today = formatDateInputValue();
const dailyEvents = [
  { event_id: 1, event_type: "appointment", event_date: today, status: "confirmed", service: "Consultation", patient_id: 1, nom: "Alpha", prenom: "One", telephone: "0555000001" },
  { event_id: 2, event_type: "visit", event_date: today, status: "visited", service: "", patient_id: 1, nom: "Alpha", prenom: "One", telephone: "0555000001" },
  { event_id: 3, event_type: "appointment", event_date: today, status: "pending", service: "Control", patient_id: 2, nom: "Beta", prenom: "Two", telephone: "0555000002" },
];

beforeEach(() => {
  api.get.mockReset();
  api.get.mockResolvedValue({ data: dailyEvents });
});

test("loads daily patients and events, filters the list, and opens a day timeline", async () => {
  render(
    <MemoryRouter initialEntries={["/history"]}>
      <Routes>
        <Route path="/history" element={<PatientHistoryPage />} />
        <Route path="/history/patient/:id" element={<p>Selected patient timeline</p>} />
      </Routes>
      <Location />
    </MemoryRouter>
  );

  expect(await screen.findByText("Alpha One")).toBeInTheDocument();
  expect(screen.getByText("Visit recorded")).toBeInTheDocument();
  expect(screen.getByText("Appointment · confirmed · Consultation")).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/history/day", { params: { date: today } });

  fireEvent.change(screen.getByRole("searchbox", { name: "Search patient history by name or phone" }), { target: { value: "0555000002" } });
  expect(screen.queryByText("Alpha One")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Patient timeline" }));
  expect(screen.getByTestId("current-path")).toHaveTextContent("/history/patient/2");
});

test("reloads daily records when a different day is selected", async () => {
  render(<MemoryRouter><PatientHistoryPage /></MemoryRouter>);
  expect(await screen.findByText("Alpha One")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-12-17" } });
  await waitFor(() => expect(api.get).toHaveBeenLastCalledWith("/history/day", { params: { date: "2026-12-17" } }));
});

test("shows daily history loading errors", async () => {
  api.get.mockRejectedValueOnce({ response: { data: { error: "Daily history unavailable" } } });
  render(<MemoryRouter><PatientHistoryPage /></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Daily history unavailable");
});

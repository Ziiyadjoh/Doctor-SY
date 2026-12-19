import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "../api";
import { formatDateInputValue, formatDateOnly } from "../utils/date";
import ListeAppointments from "./ListeAppointments";

jest.mock("../api", () => ({ get: jest.fn(), put: jest.fn(), delete: jest.fn() }));

const appointment = {
  appointment_id: 10,
  appointment_date: formatDateInputValue(),
  status: "pending",
  motif: "Consultation",
  nom: "Patient",
  prenom: "Test",
  telephone: "0555123456",
};

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: [appointment] });
});

test("loads and displays date-only appointment values without timezone shifts", async () => {
  render(<ListeAppointments onClose={jest.fn()} />);
  expect(await screen.findByText(formatDateOnly(appointment.appointment_date))).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/allappointments");
});

test("updates status and cancels through their matching endpoints", async () => {
  api.put.mockResolvedValue({ data: { appointment: { appointment_id: 10, status: "confirmed" } } });
  api.delete.mockResolvedValue({ data: { message: "Appointment cancelled" } });
  render(<ListeAppointments onClose={jest.fn()} />);

  const status = await screen.findByRole("combobox", { name: "Status for Patient Test" });
  fireEvent.change(status, { target: { value: "confirmed" } });
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/appointments/10/status", { status: "confirmed" }));
  await waitFor(() => expect(status).toHaveValue("confirmed"));

  fireEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmer" }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/deleteappointments/10"));
  await waitFor(() => expect(screen.queryByText("Patient")).not.toBeInTheDocument());
});

test("moves past and terminal appointments into the archive with their appointment day", async () => {
  const past = { ...appointment, appointment_id: 9, appointment_date: "2020-01-02", nom: "Past" };
  api.get.mockResolvedValueOnce({ data: [past, appointment] });
  api.get.mockResolvedValueOnce({ data: [{ ...past, status: "no_show" }] });
  render(<ListeAppointments onClose={jest.fn()} />);

  expect(await screen.findByText("Patient")).toBeInTheDocument();
  const upcomingList = await screen.findByRole("list", { name: "Upcoming appointments" });
  expect(upcomingList).toHaveTextContent("Patient");
  expect(upcomingList).not.toHaveTextContent("Past");
  fireEvent.click(screen.getByRole("button", { name: "Archive" }));
  expect(await screen.findByText("Past")).toBeInTheDocument();
  const archive = await screen.findByRole("list", { name: "Archived appointments" });
  expect(archive).toHaveTextContent("Past");
  expect(archive).toHaveTextContent(formatDateOnly("2020-01-02"));
  expect(api.get).toHaveBeenLastCalledWith("/appointments/archive");
});

test("lets staff confirm a pending past appointment or mark it as absent", async () => {
  api.put.mockResolvedValue({ data: { appointment: { appointment_id: 9, status: "no_show" } } });
  const past = { ...appointment, appointment_id: 9, appointment_date: "2020-01-02", nom: "Past" };
  api.get.mockResolvedValueOnce({ data: [past] });
  api.get.mockResolvedValueOnce({ data: [past] });
  render(<ListeAppointments onClose={jest.fn()} />);

  fireEvent.click(await screen.findByRole("button", { name: "Archive" }));
  const status = await screen.findByRole("combobox", { name: "Status for Past Test" });
  expect(status).toHaveTextContent("Confirmé");
  expect(status).toHaveTextContent("Absent / non présenté");
  fireEvent.change(status, { target: { value: "no_show" } });

  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/appointments/9/status", { status: "no_show" }));
  await waitFor(() => expect(screen.getByText("Absent / non présenté")).toBeInTheDocument());
});

test("shows appointment list loading errors to the user", async () => {
  api.get.mockRejectedValueOnce({ response: { data: { error: "Appointments unavailable" } } });
  render(<ListeAppointments onClose={jest.fn()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Appointments unavailable");
});

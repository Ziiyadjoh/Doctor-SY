import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "../api";
import { formatDateInputValue } from "../utils/date";
import FormulaireRdv from "./FormulaireRdv";

jest.mock("../api", () => ({ post: jest.fn() }));

const dateOffset = (days) => {
  const date = new Date(`${formatDateInputValue()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const fillRequiredFields = (container, appointmentDate = formatDateInputValue()) => {
  const values = {
    nom: "Patient",
    prenom: "Test",
    date_naissance: "1990-01-01",
    telephone: "0555123456",
    prestation: "Consultation",
    dateRdv: appointmentDate,
  };
  Object.entries(values).forEach(([name, value]) => {
    fireEvent.change(container.querySelector(`[name="${name}"]`), { target: { value } });
  });
  return values;
};

beforeEach(() => api.post.mockReset());

test("date picker blocks dates before the clinic's current date", () => {
  const { container } = render(<FormulaireRdv />);
  expect(container.querySelector('[name="dateRdv"]')).toHaveAttribute("min", formatDateInputValue());
});

test("rejects a past date in the form without calling the API", async () => {
  const { container } = render(<FormulaireRdv />);
  fillRequiredFields(container, dateOffset(-1));
  fireEvent.submit(container.querySelector("form"));

  expect(await screen.findByText("La date du rendez-vous ne peut pas être dans le passé.")).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
});

test("sends the date-only appointment payload and displays server errors", async () => {
  const onSubmit = jest.fn();
  api.post.mockResolvedValueOnce({ data: { appointment_id: 10 } });
  const { container, rerender } = render(<FormulaireRdv onSubmit={onSubmit} />);
  const fields = fillRequiredFields(container);
  fireEvent.submit(container.querySelector("form"));

  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/appointments", {
    nom: fields.nom,
    prenom: fields.prenom,
    telephone: fields.telephone,
    dob: fields.date_naissance,
    date_rdv: fields.dateRdv,
    duree_prevue: 30,
    motif: fields.prestation,
  }));
  expect(onSubmit).toHaveBeenCalled();

  api.post.mockRejectedValueOnce({ response: { data: { error: "Appointment cannot be booked in the past" } } });
  rerender(<FormulaireRdv />);
  fillRequiredFields(container);
  fireEvent.submit(container.querySelector("form"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Appointment cannot be booked in the past");
});

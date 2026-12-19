import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { CabinetProvider } from "../CabinetContext";
import Navbar from "./Navbar";

const Location = () => <output data-testid="current-path">{useLocation().pathname}</output>;

const renderNavbar = (role) => {
  localStorage.setItem("authUser", JSON.stringify({ role }));
  localStorage.setItem("authToken", "session-token");
  render(
    <MemoryRouter initialEntries={["/patient/10"]}>
      <CabinetProvider>
        <Navbar />
        <Routes>
          <Route path="/patient/:id" element={<span>Patient record</span>} />
          <Route path="/home1" element={<span>Doctor dashboard</span>} />
          <Route path="/home2" element={<span>Reception dashboard</span>} />
          <Route path="/history" element={<span>Patient history directory</span>} />
          <Route path="/history/patient/:id" element={<span>Patient day timeline</span>} />
        </Routes>
        <Location />
      </CabinetProvider>
    </MemoryRouter>
  );
};

afterEach(() => localStorage.clear());

test.each([
  ["admin", "/home1"],
  ["staff", "/home2"],
])("Dashboard returns %s from a patient page without logging out", (role, expectedPath) => {
  renderNavbar(role);
  fireEvent.click(screen.getByRole("button", { name: "Dashboard" }));
  expect(screen.getByTestId("current-path")).toHaveTextContent(expectedPath);
  expect(localStorage.getItem("authToken")).toBe("session-token");
});

test.each(["admin", "staff"])("allows %s to open daily history", (role) => {
  renderNavbar(role);
  fireEvent.click(screen.getByRole("button", { name: "Patient history" }));
  expect(screen.getByTestId("current-path")).toHaveTextContent("/history");
});

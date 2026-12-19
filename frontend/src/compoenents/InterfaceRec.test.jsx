import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { CabinetProvider } from "../CabinetContext";
import InterfaceRec from "./InterfaceRec";

const Location = () => <output data-testid="current-path">{useLocation().pathname}</output>;

test("reception dashboard opens the daily history page", () => {
  render(
    <MemoryRouter initialEntries={["/home2"]}>
      <CabinetProvider>
        <Routes>
          <Route path="/home2" element={<InterfaceRec />} />
          <Route path="/history" element={<p>Daily history page</p>} />
        </Routes>
        <Location />
      </CabinetProvider>
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole("button", { name: /Historique quotidien/ }));
  expect(screen.getByTestId("current-path")).toHaveTextContent("/history");
});

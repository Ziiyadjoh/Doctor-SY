import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./compoenents/Login";
import "./index.css";
import InterfaceDoc from "./compoenents/InterfaceDoc";
import InterfaceRec from "./compoenents/InterfaceRec";
import Layout from "./compoenents/Layout";
import Profile from "./compoenents/Profile";
import PatientHistoryPage from "./compoenents/PatientHistoryPage";
import PatientVisitHistoryPage from "./compoenents/PatientVisitHistoryPage";
import { CabinetProvider } from "./CabinetContext";

function ProtectedRoute({ roles, children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("authUser") || "null");
  } catch (_error) {
    localStorage.removeItem("authUser");
  }
  return user && roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <CabinetProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route
          path="/home1"
          element={
            <ProtectedRoute roles={["admin"]}><Layout><InterfaceDoc /></Layout></ProtectedRoute>
          }
        />
        <Route
          path="/home2"
          element={
            <ProtectedRoute roles={["staff"]}><Layout><InterfaceRec /></Layout></ProtectedRoute>
          }
        />
        <Route
          path="/patient/:id"
          element={
            <ProtectedRoute roles={["admin"]}><Layout><Profile /></Layout></ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute roles={["admin", "staff"]}><Layout><PatientHistoryPage /></Layout></ProtectedRoute>
          }
        />
        <Route
          path="/history/patient/:id"
          element={
            <ProtectedRoute roles={["admin", "staff"]}><Layout><PatientVisitHistoryPage /></Layout></ProtectedRoute>
          }
        />
      </Routes>
    </CabinetProvider>
  );
}

export default App;

import React, { useCallback, useEffect, useState } from "react";
import { IconButton, Button } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import CloseIcon from "@mui/icons-material/Close";
import ConfirmWindow from "./ConfirmWindow";
import FormulaireRdv from "./FormulaireRdv";
import api from "../api";
import { formatDateInputValue, formatDateOnly } from "../utils/date";

const ListeAppointments = ({ onClose }) => {
  const [view, setView] = useState("upcoming");
  const [appointments, setAppointments] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [showFormRdv, setShowFormRdv] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);
  const [cancellingAppointment, setCancellingAppointment] = useState(false);

  const fetchAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    setErrorMessage("");
    try {
      const res = view === "archive"
        ? await api.get("/appointments/archive")
        : await api.get("/allappointments");
      setAppointments(res.data);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || "Could not load appointments.");
    } finally {
      setAppointmentsLoading(false);
    }
  }, [view]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const openConfirm = (id) => {
    setSelectedId(id);
    setConfirmOpen(true);
  };

  const handleCancel = () => {
    setConfirmOpen(false);
    setSelectedId(null);
  };

  const handleConfirm = async () => {
    if (!selectedId || cancellingAppointment) return;
    setCancellingAppointment(true);
    try {
      await api.delete(`/deleteappointments/${selectedId}`);
      setAppointments((prev) => prev.filter((app) => app.appointment_id !== selectedId));
    } catch (err) {
      console.error(err);
      setErrorMessage(err.response?.data?.error || "Could not cancel this appointment.");
    } finally {
      setCancellingAppointment(false);
      handleCancel();
    }
  };

  const handleStatusChange = async (appointmentId, status) => {
    if (updatingAppointmentId !== null) return;
    setErrorMessage("");
    setUpdatingAppointmentId(appointmentId);
    try {
      await api.put(`/appointments/${appointmentId}/status`, { status });
      if (status === "cancelled" && view !== "archive") {
        setAppointments((prev) => prev.filter((app) => app.appointment_id !== appointmentId));
      } else {
        setAppointments((prev) => prev.map((app) => app.appointment_id === appointmentId ? { ...app, status } : app));
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.error || "Could not update appointment status.");
    } finally {
      setUpdatingAppointmentId(null);
    }
  };

  const nextStatuses = {
    pending: ["confirmed", "no_show", "cancelled"],
    confirmed: ["waiting", "no_show", "cancelled"],
    waiting: ["completed", "no_show", "cancelled"],
    completed: [],
    no_show: [],
    cancelled: [],
  };
  const statusLabels = {
    pending: "En attente",
    confirmed: "Confirmé",
    waiting: "Présent",
    completed: "Terminé",
    no_show: "Absent / non présenté",
    cancelled: "Annulé",
  };
  const renderStatus = (app) => (nextStatuses[app.status] || []).length > 0 ? (
    <select
      aria-label={`Status for ${app.nom} ${app.prenom}`}
      value={app.status}
      disabled={updatingAppointmentId === app.appointment_id}
      onChange={(event) => handleStatusChange(app.appointment_id, event.target.value)}
    >
      <option value={app.status}>{statusLabels[app.status] || app.status}</option>
      {(nextStatuses[app.status] || []).map((status) => <option key={status} value={status}>{statusLabels[status] || status}</option>)}
    </select>
  ) : <span>{statusLabels[app.status] || app.status}</span>;
  const today = formatDateInputValue();
  const visibleAppointments = view === "archive"
    ? appointments
    : appointments.filter((app) => app.appointment_date >= today);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto px-2">
      <div
        className="bg-white/90 rounded-2xl shadow-2xl p-4 sm:p-8 w-full max-w-4xl"
        style={{
          position: "fixed",
          top: "80px",
          left: "50%",
          transform: "translateX(-50%)",
          maxHeight: "80vh",
          overflowY: "auto",
        }}
      >
        <IconButton aria-label="close" onClick={onClose} sx={{ position: "absolute", top: 0, right: 10 }}>
          <CloseIcon />
        </IconButton>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-[#147d78]">{view === "archive" ? "Archive des rendez-vous" : "Liste des rendez-vous"}</h2>
            <div className="flex gap-2 mt-3">
              <button type="button" aria-pressed={view === "upcoming"} onClick={() => setView("upcoming")} className="px-3 py-1 rounded border">À venir</button>
              <button type="button" aria-pressed={view === "archive"} onClick={() => setView("archive")} className="px-3 py-1 rounded border">Archive</button>
            </div>
          </div>
          {view === "upcoming" && <Button
            variant="contained"
            sx={{ backgroundColor: "#147d78", "&:hover": { backgroundColor: "#0d625f" } }}
            onClick={() => setShowFormRdv(true)}
          >
            Ajouter un Appointment
          </Button>}
        </div>

        {errorMessage && <p role="alert" className="text-red-600">{errorMessage}</p>}
        {appointmentsLoading && <p role="status">Loading appointments…</p>}
        <ul aria-label={view === "archive" ? "Archived appointments" : "Upcoming appointments"}>
          {!appointmentsLoading && visibleAppointments.length === 0 && !errorMessage && <li>{view === "archive" ? "Aucun rendez-vous archivé." : "No upcoming appointments."}</li>}
          {!appointmentsLoading && visibleAppointments.map((app) => (
            <li key={app.appointment_id} className="grid grid-cols-7 gap-2 py-2 border-b items-center">
              <span>{app.nom}</span>
              <span>{app.prenom}</span>
              <span>{app.motif}</span>
              <span>{formatDateOnly(app.appointment_date)}</span>
              <span>{app.telephone}</span>
              {renderStatus(app)}
              {view === "upcoming" && nextStatuses[app.status]?.includes("cancelled") && <IconButton aria-label="Cancel appointment" color="error" onClick={() => openConfirm(app.appointment_id)}><DeleteIcon /></IconButton>}
            </li>
          ))}
        </ul>

        <ConfirmWindow
          open={confirmOpen}
          title="Annuler le rendez-vous ?"
          content="Êtes-vous sûr de vouloir annuler ce rendez-vous ? Son historique sera conservé."
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      </div>
      {showFormRdv && (
        <FormulaireRdv
          onSubmit={async () => {
            await fetchAppointments();
            setShowFormRdv(false);
          }}
          onBack={() => setShowFormRdv(false)}
        />
      )}
    </div>
  );
};

export default ListeAppointments;

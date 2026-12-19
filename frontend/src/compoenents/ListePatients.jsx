import React, { useCallback, useEffect, useState } from "react";
import { IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import ConfirmWindow from "./ConfirmWindow";
import FormulePatient from "./FormulePatient";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { formatDateOnly } from "../utils/date";

const ListePatients = ({ onClose, onUpdateCount, showViewButton = false }) => {
  const [patients, setPatients] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [showFormPatient, setShowFormPatient] = useState(false);
  const [view, setView] = useState("today");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [removing, setRemoving] = useState(false);
  const navigate = useNavigate();

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = view === "archive"
        ? await api.get("/waiting-room/archive")
        : await api.get("/AllWaitingPatients");
      setPatients(res.data);
      if (view === "today" && onUpdateCount) onUpdateCount(res.data.length);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || "Impossible de charger la salle d’attente.");
    } finally {
      setLoading(false);
    }
  }, [onUpdateCount, view]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const openConfirm = (id) => {
    setSelectedId(id);
    setConfirmOpen(true);
  };

  const handleCancel = () => {
    setConfirmOpen(false);
    setSelectedId(null);
  };

  const handleConfirm = async () => {
    if (!selectedId || removing) return;
    setRemoving(true);
    try {
      await api.delete(`/deletewaitingpatients/${selectedId}`);
      const newPatients = patients.filter((p) => (p.queue_id || p.patient_id) !== selectedId);
      setPatients(newPatients);
      onUpdateCount && onUpdateCount(newPatients.length);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || "Impossible d’archiver ce patient.");
    } finally {
      setRemoving(false);
      handleCancel();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto">
      <div
        className="bg-white/90 rounded-2xl shadow-2xl p-10 w-full max-w-3xl"
        style={{
          position: "fixed",
          top: "80px",
          left: "50%",
          transform: "translateX(-50%)",
          maxHeight: "80vh",
          overflowY: "auto",
        }}
      >
        <IconButton aria-label="close" onClick={onClose} sx={{ position: "absolute", top: 16, right: 10 }}>
          <CloseIcon />
        </IconButton>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <h2 className="text-3xl font-bold text-[#147d78]">{view === "today" ? "File d’attente d’aujourd’hui" : "Archive de la salle d’attente"}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={view === "today"} onClick={() => setView("today")} className="px-4 py-2 rounded-lg border">Aujourd’hui</button>
            <button type="button" aria-pressed={view === "archive"} onClick={() => setView("archive")} className="px-4 py-2 rounded-lg border">Archive</button>
            {view === "today" && <button
              type="button"
              className="bg-[#147d78] text-white px-6 py-2 rounded-lg shadow hover:bg-[#0d625f] font-semibold"
              onClick={() => setShowFormPatient(true)}
            >
              Ajouter un patient
            </button>}
          </div>
        </div>

        {errorMessage && <p role="alert" className="text-red-600">{errorMessage}</p>}
        {loading && <p role="status">Chargement…</p>}
        <div className="mb-4">
          <div className="grid grid-cols-7 gap-4 font-semibold text-[#147d78] border-b pb-2 mb-2">
            <span>Nom</span>
            <span>Prénom</span>
            <span>Date de naissance</span>
            <span>Telephone</span>
            <span>Adresse</span>
            <span>{view === "today" ? "Position" : "Jour d’arrivée / état"}</span>
            <span>Actions</span>
          </div>
          <ul className="divide-y divide-gray-200">
            {!loading && patients.length === 0 && !errorMessage && <li>{view === "today" ? "Aucun patient en attente aujourd’hui." : "Aucun patient dans l’archive."}</li>}
            {!loading && patients.map((patient) => (
              <li
                key={patient.queue_id || patient.patient_id}
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-4 py-3 items-center"
              >
                <span className="truncate">{patient.nom}</span>
                <span className="truncate">{patient.prenom}</span>
                <span className="truncate">
                  {patient.dob ? formatDateOnly(patient.dob) : patient.date_naissance}
                </span>
                <span className="truncate">{patient.telephone}</span>
                <span className="truncate pr-4">{patient.adresse || patient.address}</span>
                <span>{view === "today" ? `#${patient.queue_number}` : `${patient.queue_date ? formatDateOnly(patient.queue_date) : "Date inconnue"} · ${patient.status}${patient.archive_reason ? ` · ${patient.archive_reason}` : ""}`}</span>
                <div className="flex space-x-2 justify-start md:justify-end">
                  {showViewButton && (
                    <button
                      className="px-3 py-1 text-sm rounded bg-[#eaf5f3] text-[#147d78]"
                      onClick={() => navigate(`/patient/${patient.patient_id}`)}
                    >
                      View
                    </button>
                  )}
                  {view === "today" && <IconButton aria-label={`Archive ${patient.nom} ${patient.prenom}`} color="error" onClick={() => openConfirm(patient.queue_id || patient.patient_id)}>
                    <DeleteIcon />
                  </IconButton>}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <ConfirmWindow
          open={confirmOpen}
          title="Archiver le patient de la file ?"
          content="Le patient sera retiré de la file d’aujourd’hui et restera dans l’archive."
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      </div>

      {showFormPatient && (
        <FormulePatient
          onSubmit={() => {
            fetchPatients();
            setShowFormPatient(false);
          }}
          onBack={() => setShowFormPatient(false)}
        />
      )}
    </div>
  );
};

export default ListePatients;

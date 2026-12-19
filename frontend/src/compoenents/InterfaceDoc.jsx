import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Cake, MapPin, Phone, RefreshCw, Search, Trash2, UsersRound } from "lucide-react";
import ListePatients from "./ListePatients";
import ListeAppointments from "./ListeAppointments";
import api from "../api";
import { formatDateInputValue, formatDateOnly } from "../utils/date";
import { useCabinet } from "../CabinetContext";

const InterfaceDoc = () => {
  const navigate = useNavigate();
  const [waitingPatientsCount, setWaitingPatientsCount] = useState(0);
  const [scheduledAppointments, setScheduledAppointments] = useState(0);
  const [appointmentsError, setAppointmentsError] = useState("");
  const [showAppointments, setShowAppointments] = useState(false);
  const [showPatients, setShowPatients] = useState(false);
  const [patientsWithConsultations, setPatientsWithConsultations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const { registerHandlers } = useCabinet();

  useEffect(() => {
    fetchWaitingPatients();
    fetchTodayAppointments();
    fetchPatientsWithConsultations();
  }, []);

  useEffect(() => {
    registerHandlers({
      onPatientsClick: () => setShowPatients(true),
      onAppointmentsClick: () => setShowAppointments(true),
    });
    return () => registerHandlers({ onPatientsClick: null, onAppointmentsClick: null });
  }, [registerHandlers]);

  const fetchWaitingPatients = async () => {
    try {
      const res = await api.get("/AllWaitingPatients");
      setWaitingPatientsCount(res.data.length || 0);
    } catch (err) {
      console.error("Error fetching waiting patients:", err);
    }
  };

  const fetchTodayAppointments = async () => {
    try {
      const res = await api.get("/allappointments");
      const today = formatDateInputValue();
      setScheduledAppointments(res.data.filter((appointment) =>
        appointment.appointment_date >= today && ["pending", "confirmed", "waiting"].includes(appointment.status)
      ).length);
      setAppointmentsError("");
    } catch (err) {
      setAppointmentsError(err.response?.data?.error || "Could not load appointments.");
      console.error("Error fetching appointments:", err);
    }
  };

  const fetchPatientsWithConsultations = async () => {
    try {
      const res = await api.get("/patientsWithConsultations");
      setPatientsWithConsultations(res.data || []);
    } catch (err) {
      console.error("Error fetching patients with consultations:", err);
    }
  };

  const handleDeletePatient = async (id) => {
    if (!window.confirm("Archive this patient record? Their medical and payment history will be retained.")) return;
    try {
      await api.delete("/patients/" + id);
      setPatientsWithConsultations((prev) => prev.filter((patient) => String(patient.patient_id) !== String(id)));
    } catch (err) {
      console.error("Error deleting patient:", err);
    }
  };

  const filteredPatients = patientsWithConsultations.filter((patient) => {
    const query = searchQuery.toLowerCase().trim();
    const fullName = (patient.nom || "") + " " + (patient.prenom || "");
    return fullName.toLowerCase().includes(query) || (patient.telephone && patient.telephone.includes(query));
  });

  return (
    <div className="doctor-dashboard">
      <div className="doctor-dashboard-inner">
        <header className="doctor-dashboard-header">
          <div>
            <span className="doctor-eyebrow">CABINET DOCTOR SY · ESPACE MÉDECIN</span>
            <h1>Doctor dashboard</h1>
            <p>A clear view of today’s patients and appointments.</p>
          </div>
          <button className="doctor-header-action" type="button" onClick={() => setShowAppointments(true)}>
            <CalendarDays size={17} /> View appointments <ArrowRight size={16} />
          </button>
        </header>

        <section className="doctor-metric-grid" aria-label="Clinic overview">
          <article className="doctor-metric-card">
            <div className="doctor-metric-top">
              <span className="doctor-metric-icon doctor-icon-patients"><UsersRound size={20} /></span>
              <span className="doctor-metric-label">WAITING ROOM</span>
            </div>
            <div className="doctor-metric-value">{waitingPatientsCount}</div>
            <div className="doctor-metric-bottom"><span>Patients waiting to be seen</span><button type="button" onClick={() => setShowPatients(true)}>Open list <ArrowRight size={15} /></button></div>
          </article>
          <article className="doctor-metric-card">
            <div className="doctor-metric-top">
              <span className="doctor-metric-icon doctor-icon-appointments"><CalendarDays size={20} /></span>
              <span className="doctor-metric-label">SCHEDULE</span>
            </div>
            <div className="doctor-metric-value">{scheduledAppointments}</div>
            <div className="doctor-metric-bottom"><span>Scheduled appointments</span><button type="button" onClick={() => setShowAppointments(true)}>Open schedule <ArrowRight size={15} /></button></div>
            {appointmentsError && <p role="alert" className="text-red-600">{appointmentsError}</p>}
          </article>
        </section>

        <section className="doctor-patient-section" aria-labelledby="doctor-patients-title">
          <div className="doctor-section-heading">
            <div><span className="doctor-eyebrow">PATIENT RECORDS</span><h2 id="doctor-patients-title">Patients with consultations</h2><p>Open a patient record to view their consultation history.</p></div>
            <div className="doctor-patient-tools">
              <label className="doctor-search"><Search size={17} aria-hidden="true" /><input type="search" placeholder="Search by name or phone" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} aria-label="Search patients by name or phone" /></label>
              <button className="doctor-refresh-button" type="button" onClick={fetchPatientsWithConsultations} aria-label="Refresh patient list" title="Refresh"><RefreshCw size={17} /></button>
            </div>
          </div>
          {filteredPatients.length > 0 ? (
            <div className="doctor-patient-grid">
              {filteredPatients.map((patient) => {
                const fullName = ((patient.nom || "") + " " + (patient.prenom || "")).trim();
                const initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                return (
                  <article className="doctor-patient-card" key={patient.patient_id}>
                    <button className="doctor-patient-main" type="button" onClick={() => navigate("/patient/" + patient.patient_id)}>
                      <span className="doctor-patient-avatar">{initials || <UsersRound size={19} />}</span>
                      <span className="doctor-patient-info"><strong>{fullName || "Patient"}</strong><span className="doctor-patient-phone"><Phone size={14} /> {patient.telephone || "Phone not provided"}</span></span>
                      <span className="doctor-open-record" aria-label="Open patient record"><ArrowRight size={17} /></span>
                    </button>
                    <div className="doctor-patient-details">
                      <span><Cake size={14} /> {patient.dob ? formatDateOnly(patient.dob) : "Date of birth not provided"}</span>
                      <span><MapPin size={14} /> {patient.address || "Address not provided"}</span>
                    </div>
                    <button className="doctor-delete-button" type="button" onClick={() => handleDeletePatient(patient.patient_id)} aria-label={"Delete " + fullName} title="Delete patient"><Trash2 size={16} /></button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="doctor-empty-state"><span className="doctor-empty-icon"><UsersRound size={22} /></span><strong>{searchQuery ? "No matching patients" : "No patient records yet"}</strong><span>{searchQuery ? "Try another name or phone number." : "Patients with consultations will appear here."}</span></div>
          )}
        </section>
      </div>
      {showPatients && <ListePatients onClose={() => setShowPatients(false)} onUpdateCount={setWaitingPatientsCount} showViewButton />}
      {showAppointments && <ListeAppointments onClose={() => setShowAppointments(false)} />}
    </div>
  );
};

export default InterfaceDoc;

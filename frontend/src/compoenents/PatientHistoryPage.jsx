import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDateInputValue, formatDateOnly } from "../utils/date";
import api from "../api";

const PatientHistoryPage = () => {
  const [selectedDate, setSelectedDate] = useState(formatDateInputValue());
  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get("/history/day", { params: { date: selectedDate } })
      .then((response) => {
        if (active) setEvents(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || "Could not load daily patient history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [selectedDate]);

  const patients = useMemo(() => {
    const byPatient = new Map();
    events.forEach((event) => {
      if (!byPatient.has(event.patient_id)) byPatient.set(event.patient_id, { ...event, events: [] });
      byPatient.get(event.patient_id).events.push(event);
    });
    const query = searchQuery.trim().toLowerCase();
    return Array.from(byPatient.values()).filter((patient) =>
      !query || `${patient.nom || ""} ${patient.prenom || ""}`.toLowerCase().includes(query) ||
      (patient.telephone || "").includes(query)
    );
  }, [events, searchQuery]);

  return (
    <main className="doctor-dashboard">
      <div className="doctor-dashboard-inner">
        <header className="doctor-dashboard-header">
          <div>
            <span className="doctor-eyebrow">CABINET DOCTOR SY · PATIENT HISTORY</span>
            <h1>Daily patient history</h1>
            <p>See who was scheduled or seen on a selected day.</p>
          </div>
        </header>
        <section className="doctor-patient-section" aria-labelledby="patient-history-title">
          <div className="doctor-section-heading">
            <div><span className="doctor-eyebrow">DAILY ACTIVITY</span><h2 id="patient-history-title">Patients by day</h2></div>
            <div className="flex flex-wrap gap-3 items-center">
              <label htmlFor="history-date">Date</label>
              <input id="history-date" type="date" max={formatDateInputValue()} value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
              <label className="doctor-search">
                <input type="search" placeholder="Search by name or phone" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} aria-label="Search patient history by name or phone" />
              </label>
            </div>
          </div>
          {loading && <p role="status">Loading daily patient history…</p>}
          {error && <p role="alert" className="text-red-600">{error}</p>}
          {!loading && !error && patients.length === 0 && <p>{searchQuery ? "No matching patients for this day." : "No patients scheduled or seen on this day."}</p>}
          {!loading && !error && <div className="doctor-patient-grid">
            {patients.map((patient) => (
              <article className="doctor-patient-card" key={patient.patient_id}>
                <div className="doctor-patient-main">
                  <span className="doctor-patient-info"><strong>{patient.nom} {patient.prenom}</strong><span className="doctor-patient-phone">{patient.telephone || "Phone not provided"}</span></span>
                  <button type="button" className="doctor-open-record" onClick={() => navigate(`/history/patient/${patient.patient_id}`)}>Patient timeline</button>
                </div>
                <ul className="doctor-patient-details" aria-label={`Activity for ${patient.nom} ${patient.prenom} on ${formatDateOnly(selectedDate)}`}>
                  {patient.events.map((event) => (
                    <li key={`${event.event_type}-${event.event_id}`}>
                      {event.event_type === "visit" ? "Visit recorded" : `Appointment · ${event.status}${event.service ? ` · ${event.service}` : ""}`}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>}
        </section>
      </div>
    </main>
  );
};

export default PatientHistoryPage;

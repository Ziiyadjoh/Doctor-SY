import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { formatDateOnly } from "../utils/date";

const PatientVisitHistoryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/history/patient/${id}`)
      .then((response) => {
        if (active) {
          setPatient(response.data.patient);
          setEvents(response.data.events);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || "Could not load patient history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const days = useMemo(() => {
    const byDay = new Map();
    events.forEach((event) => {
      if (!byDay.has(event.event_date)) byDay.set(event.event_date, []);
      byDay.get(event.event_date).push(event);
    });
    return Array.from(byDay.entries());
  }, [events]);

  return (
    <main className="doctor-dashboard">
      <div className="doctor-dashboard-inner">
        <header className="doctor-dashboard-header">
          <div>
            <span className="doctor-eyebrow">PATIENT TIMELINE</span>
            <h1>{patient ? `${patient.nom} ${patient.prenom}` : "Patient history"}</h1>
            <p>{patient?.telephone || "Visit and appointment activity, grouped by day."}</p>
          </div>
          <button type="button" className="doctor-header-action" onClick={() => navigate("/history")}>Back to daily history</button>
        </header>
        {loading && <p role="status">Loading patient history…</p>}
        {error && <p role="alert" className="text-red-600">{error}</p>}
        {!loading && !error && days.length === 0 && <p>No appointment or visit history found.</p>}
        {!loading && !error && days.map(([day, dayEvents]) => (
          <section className="doctor-patient-section" key={day} aria-labelledby={`history-day-${day}`}>
            <div className="doctor-section-heading"><h2 id={`history-day-${day}`}>{formatDateOnly(day)}</h2></div>
            <ul>
              {dayEvents.map((event) => (
                <li key={`${event.event_type}-${event.event_id}`} className="py-3 border-b">
                  {event.event_type === "visit" ? "Visit recorded" : `Appointment · ${event.status}${event.service ? ` · ${event.service}` : ""}`}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
};

export default PatientVisitHistoryPage;

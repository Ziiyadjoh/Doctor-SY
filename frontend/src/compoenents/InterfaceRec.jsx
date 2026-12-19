import React, { useEffect, useState } from "react";
import ListeAppointments from "./ListeAppointments";
import ListePatients from "./ListePatients";
import Presentation from "./Presentation";
import { useCabinet } from "../CabinetContext";
import { useNavigate } from "react-router-dom";

const InterfaceRec = () => {
  const [showPatients, setShowPatients] = useState(false);
  const [showAppointments, setShowAppointments] = useState(false);
  const { registerHandlers } = useCabinet();
  const navigate = useNavigate();

  useEffect(() => {
    registerHandlers({
      onPatientsClick: () => setShowPatients(true),
      onAppointmentsClick: () => setShowAppointments(true),
    });
    return () => registerHandlers({ onPatientsClick: null, onAppointmentsClick: null });
  }, [registerHandlers]);

  return (
    <div className="reception-page-shell">
      <Presentation
        onOpenPatients={() => setShowPatients(true)}
        onOpenAppointments={() => setShowAppointments(true)}
        onOpenHistory={() => navigate("/history")}
      />

      {showPatients && <ListePatients onClose={() => setShowPatients(false)} />}

      {showAppointments && (
        <ListeAppointments onClose={() => setShowAppointments(false)} />
      )}
    </div>
  );
};

export default InterfaceRec;

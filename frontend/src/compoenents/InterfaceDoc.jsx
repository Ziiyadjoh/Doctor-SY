import React, { useEffect, useState } from "react";
import axios from "axios";
import Card from "./Card";
import ListePatients from "./ListePatients";
import ListeAppointments from "./ListeAppointments";
import { useNavigate } from "react-router-dom";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";

const InterfaceDoc = () => {
  const navigate = useNavigate();
  const [waitingPatientsCount, setWaitingPatientsCount] = useState(0);
  const [todayAppointments, setTodayAppointments] = useState(0);
  const [showAppointments, setShowAppointments] = useState(false);
  const [showPatients, setShowPatients] = useState(false);
  const [patientsWithConsultations, setPatientsWithConsultations] = useState([]);

  // NEW: search state
  const [searchQuery, setSearchQuery] = useState("");

  // NEW: selected consultation modal state
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  useEffect(() => {
    fetchWaitingPatients();
    fetchTodayAppointments();
    fetchPatientsWithConsultations();
  }, []);

  const fetchWaitingPatients = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/AllWaitingPatients`);
      setWaitingPatientsCount(res.data.length || 0);
    } catch (err) {
      console.error("Error fetching waiting patients:", err);
    }
  };

  const fetchTodayAppointments = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/allappointments`);
      setTodayAppointments(res.data.length || 0);
    } catch (err) {
      console.error("Error fetching appointments:", err);
    }
  };

  const fetchPatientsWithConsultations = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/patientsWithConsultations`);
      setPatientsWithConsultations(res.data || []);
    } catch (err) {
      console.error("Error fetching patients with consultations:", err);
    }
  };

  // ✅ delete patient
  const handleDeletePatient = async (id) => {
    if (!window.confirm("Are you sure you want to delete this patient?")) return;

    try {
      await axios.delete(`${API_BASE_URL}/patients/${id}`);
      setPatientsWithConsultations((prev) =>
        prev.filter((p) => p.patient_id !== id)
      );
    } catch (err) {
      console.error("Error deleting patient:", err);
    }
  };

  // ✅ filter patients by search
  const filteredPatients = patientsWithConsultations.filter((p) => {
    const fullName = `${p.nom} ${p.prenom}`.toLowerCase();
    return (
      fullName.includes(searchQuery.toLowerCase()) ||
      (p.telephone && p.telephone.includes(searchQuery))
    );
  });

  return (
    <>
      <div className="p-10 space-y-8">
        <h2 className="text-3xl font-bold text-[#735a44] mb-6">
          Doctor Dashboard
        </h2>

        {/* 🔹 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card
            title="Waiting Patients"
            description="Patients waiting to be seen"
            count={waitingPatientsCount}
            color="text-[#735a44]"
            buttonText="View Patients"
            onButtonClick={() => setShowPatients(true)}
          />
          <Card
            title=" Appointments"
            description="Scheduled appointments today"
            count={todayAppointments}
            color="text-[#623910]"
            buttonText="View Appointments"
            onButtonClick={() => setShowAppointments(true)}
          />
        </div>

        {/* 🔹 Patients with consultations */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-semibold text-[#735a44]">
              Patients with Consultations
            </h3>

            <div className="flex items-center space-x-3">
              {/* Search box */}
              <input
                type="text"
                placeholder="Search patient..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#735a44]"
              />
              <button
                onClick={fetchPatientsWithConsultations}
                className="text-[#735a44] hover:text-[#4b3621] text-xl"
                title="Refresh"
              >
                🔄
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPatients.map((item) => (
              <div
                key={item.patient_id}
                onClick={() => navigate(`/patient/${item.patient_id}`)}
                className="relative cursor-pointer p-4 border rounded-lg shadow bg-white hover:bg-gray-100 transition"
              >
                {/* 🔹 Delete button (stop propagation to avoid navigation) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePatient(item.patient_id);
                  }}
                  className="absolute top-2 right-2 text-red-500 hover:text-red-700 font-bold text-lg"
                  title="Delete Patient"
                >
                  🗑
                </button>

                <div className="font-medium text-lg text-[#623910]">
                  {item.nom} {item.prenom}
                </div>
                <div className="text-gray-600 mb-2">{item.telephone}</div>

                {/* Patient infos only */}
                <div className="text-sm text-gray-700">
                  <p>
                    <span className="font-semibold">Date de naissance:</span>{" "}
                    {item.dob || "—"}
                  </p>
                  <p>
                    <span className="font-semibold">Adresse:</span>{" "}
                    {item.address || "—"}
                  </p>
                </div>
              </div>
            ))}
            {filteredPatients.length === 0 && (
              <p className="text-gray-500">No patients found.</p>
            )}
          </div>
        </div>
      </div>

      {/* 🔹 Modals */}
      {showPatients && (
        <ListePatients
          onClose={() => setShowPatients(false)}
          onUpdateCount={(count) => setWaitingPatientsCount(count)}
          showViewButton={true}
        />
      )}
      {showAppointments && (
        <ListeAppointments onClose={() => setShowAppointments(false)} />
      )}

      {/* 🔹 Consultation Detail Modal */}
      {selectedConsultation && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-xl w-[500px]">
            <h3 className="text-xl font-bold text-[#623910] mb-4">
              Consultation Details
            </h3>
            <p>
              <span className="font-semibold">Patient:</span>{" "}
              {selectedConsultation.nom} {selectedConsultation.prenom}
            </p>
            <p>
              <span className="font-semibold">Phone:</span>{" "}
              {selectedConsultation.telephone}
            </p>
            <p>
              <span className="font-semibold">Diagnosis:</span>{" "}
              {selectedConsultation.diagnosis || "—"}
            </p>
            <p>
              <span className="font-semibold">Treatment:</span>{" "}
              {selectedConsultation.treatment || "—"}
            </p>
            <p>
              <span className="font-semibold">Price:</span>{" "}
              {selectedConsultation.price
                ? `${selectedConsultation.price} DA`
                : "—"}
            </p>
            <p>
              <span className="font-semibold">Date:</span>{" "}
              {new Date(
                selectedConsultation.consultation_date
              ).toLocaleDateString()}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedConsultation(null)}
                className="px-4 py-2 bg-[#735a44] text-white rounded-lg hover:bg-[#5a4433]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InterfaceDoc;

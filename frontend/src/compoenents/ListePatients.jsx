import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import ConfirmWindow from './ConfirmWindow';
import FormulePatient from './FormulePatient';
import { useNavigate } from 'react-router-dom';


const ListePatients = ({ onClose, onUpdateCount, showViewButton = false, isDoctor = false }) => {
  const [patients, setPatients] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [showFormPatient, setShowFormPatient] = useState(false);
  const [patientFormKey, setPatientFormKey] = useState(0);

  const navigate = useNavigate();
  useEffect(() => {
    axios.get('http://localhost:5000/AllWaitingPatients')
      .then(res => {
        setPatients(res.data);
        onUpdateCount && onUpdateCount(res.data.length);
      })
      .catch(err => console.error(err));
  }, [onUpdateCount]);

  const openConfirm = (id) => {
    setSelectedId(id);
    setConfirmOpen(true);
  };

  const handleCancel = () => {
    setConfirmOpen(false);
    setSelectedId(null);
  };

  const handleClosePatientForm = () => {
    setShowFormPatient(false);
    setPatientFormKey(prev => prev + 1);
  };

  const onAddPatient = () => setShowFormPatient(true);

  const handleConfirm = async () => {
    if (!selectedId) return;
    try {
      await axios.delete(`http://localhost:5000/deletewaitingpatients/${selectedId}`);
      const newPatients = patients.filter(p => (p.queue_id || p.patient_id || p.id) !== selectedId);
      setPatients(newPatients);
      onUpdateCount && onUpdateCount(newPatients.length);
    } catch (err) {
      console.error(err);
    } finally {
      handleCancel();
    }
  };

  // const movePatient = (index, direction) => {
  //   const newPatients = [...patients];
  //   const newIndex = index + direction;
  //   if (newIndex < 0 || newIndex >= patients.length) return;
  //   [newPatients[index], newPatients[newIndex]] = [newPatients[newIndex], newPatients[index]];
  //   setPatients(newPatients);
    
  //   // Optionally persist to server
  // };

   const SavemovePatient = (index, direction) => {
    const newPatients = [...patients];
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= patients.length) return;
    [newPatients[index], newPatients[newIndex]] = [newPatients[newIndex], newPatients[index]];
    setPatients(newPatients);
    const orderedIds = newPatients.map(p => p.queue_id || p.patient_id || p.id);
  axios.post('http://localhost:5000/updateQueueOrder', { orderedIds })
       .catch(err => console.error(err));
  };
  

  const handleFormPatientSubmit = (data) => {
    const newPatient = { id: patients.length + 1, ...data };
    setPatients([...patients, newPatient]);
    onUpdateCount && onUpdateCount(patients.length + 1);
    setPatientFormKey(prev => prev + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto">
      <div className="bg-white/90 rounded-2xl shadow-2xl p-10 w-full max-w-3xl"
           style={{ position: 'fixed', top: '80px', left: '50%', transform: 'translateX(-50%)', maxHeight: '80vh', overflowY: 'auto' }}>
        <IconButton aria-label="close" onClick={onClose} sx={{ position: 'absolute', top: 16, right: 10 }}>
          <CloseIcon />
        </IconButton>

        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-[#735a44]">Liste des Patients</h2>
          <button className="bg-[#735a44] text-white px-6 py-2 rounded-lg shadow hover:bg-[#5a432c] font-semibold" onClick={onAddPatient}>
            Ajouter un patient
          </button>
        </div>

        <div className="mb-4">
          <div className="grid grid-cols-6 gap-4 font-semibold text-[#735a44] border-b pb-2 mb-2">
            <span>Nom</span>
            <span>Prénom</span>
            <span>Date de naissance</span>
            <span>Telephone</span>
            <span>Adresse</span>
            <span>Actions</span>
          </div>
          <ul className="divide-y divide-gray-200">
            {patients.map((patient, index) => (
              <li key={patient.queue_id || patient.patient_id || patient.id} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 py-3 items-center">
                <span className="truncate">{patient.nom}</span>
                <span className="truncate">{patient.prenom}</span>
                <span className="truncate">{patient.dob ? new Date(patient.dob).toLocaleDateString() : patient.date_naissance}</span>
                <span className="truncate">{patient.telephone}</span>
                <span className="truncate pr-4">{patient.adresse || patient.address}</span>
                <div className="flex space-x-2 justify-start md:justify-end">
                  {showViewButton && <IconButton variant="outlined" color="info"                      
                       onClick={() => navigate(`/patient/${patient.patient_id}`)}



                  >View</IconButton>}
                  {/* {isDoctor && (
                    <>
                      <button className="px-2 py-1 bg-gray-200 rounded hover:bg-gray-300" onClick={() => movePatient(index, -1)} disabled={index === 0}>↑</button>
                      <button className="px-2 py-1 bg-gray-200 rounded hover:bg-gray-300" onClick={() => movePatient(index, 1)} disabled={index === patients.length - 1}>↓</button>
                    </>
                  )} */}
                  <IconButton color="error" onClick={() => openConfirm(patient.queue_id || patient.patient_id || patient.id)}>
                    <DeleteIcon />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        </div>

       
       <IconButton color="blue" onClick={SavemovePatient} >
                    save
                  </IconButton> 
                  <ConfirmWindow open={confirmOpen} title="Supprimer le patient ?" content="Êtes-vous sûr de vouloir supprimer ce patient définitivement ?" onCancel={handleCancel} onConfirm={handleConfirm} />
      </div>

      {showFormPatient && <FormulePatient key={patientFormKey} onSubmit={handleFormPatientSubmit} onBack={handleClosePatientForm} />}
      
    </div>
  );
};

export default ListePatients;

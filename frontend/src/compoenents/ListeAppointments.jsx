import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { IconButton, Button } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';
import ConfirmWindow from './ConfirmWindow'; // <-- reusable dialog
import FormulaireRdv from './FormulaireRdv';

const ListeAppointments = ({ onAdd, onClose }) => {
  const [appointments, setAppointments] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
    const [showFormRdv, setShowFormRdv] = React.useState(false);
      const [rdvFormKey, setRdvFormKey] = React.useState(0);

  useEffect(() => {
    axios.get('http://localhost:5000/allappointments')
      .then(res => setAppointments(res.data))
      .catch(err => console.error(err));
  }, []);

  const openConfirm = (id) => {
    setSelectedId(id);
    setConfirmOpen(true);
  };

  const handleCancel = () => {
    setConfirmOpen(false);
    setSelectedId(null);
  };

  const handleConfirm = async () => {
    if (!selectedId) return;
    try {
      await axios.delete(`http://localhost:5000/deleteappointments/${selectedId}`);
      setAppointments(prev => prev.filter(app => app.appointment_id !== selectedId));
    } catch (err) {
      console.error(err);
    } finally {
      handleCancel();
    }
  };
    const handleCloseRdvForm = () => {
    setShowFormRdv(false);
    setRdvFormKey(prev => prev + 1); // Force fresh form
  };
   const handleFormRdvSubmit = (data) => {
    // Add appointment logic here if needed
    
    // Reset form after successful submission
    setTimeout(() => {
      setRdvFormKey(prev => prev + 1);
    }, 500);
  };
   const handleAddAppointment = () => {
    // resetAllForms(); // Reset before opening new form
    setShowFormRdv(true);
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto px-2">
      <div className="bg-white/90 rounded-2xl shadow-2xl p-4 sm:p-8 w-full max-w-4xl" style={{ position: 'fixed', top: '80px', left: '50%', transform: 'translateX(-50%)', maxHeight: '80vh', overflowY: 'auto' }}>
        <IconButton aria-label="close" onClick={onClose} sx={{ position: 'absolute', top: 0, right: 10 }}>
          <CloseIcon />
        </IconButton>

        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-[#735a44]">Liste des Appointments</h2>
          <Button variant="contained" sx={{ backgroundColor: '#735a44', '&:hover': { backgroundColor: '#5a432c' } }} onClick={handleAddAppointment}>
            Ajouter un Appointment
          </Button>
        </div>

        <ul>
          {appointments.map(app => (
            <li key={app.appointment_id} className="grid grid-cols-6 gap-2 py-2 border-b items-center">
              <span>{app.nom}</span>
              <span>{app.prenom}</span>
              <span>{app.motif}</span>
              <span>{app.appointment_date ? new Date(app.appointment_date).toLocaleDateString() : ''}</span>
              <span>{app.telephone}</span>
              <IconButton color="error" onClick={() => openConfirm(app.appointment_id)}>
                <DeleteIcon />
              </IconButton>
            </li>
          ))}
        </ul>

        <ConfirmWindow
          open={confirmOpen}
          title="Supprimer le rendez-vous ?"
          content="Êtes-vous sûr de vouloir supprimer ce rendez-vous définitivement ?"
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      </div>
      {showFormRdv && (
          <FormulaireRdv 
            key={rdvFormKey} // Force fresh form
            onSubmit={handleFormRdvSubmit} 
            onBack={handleCloseRdvForm} 
          />
        )}
    </div>
  );
};

export default ListeAppointments;

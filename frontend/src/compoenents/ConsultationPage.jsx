import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Box, Typography, Button, IconButton, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Modal, Dialog, DialogTitle, DialogContent, DialogActions
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import axios from "axios";
import ConsultationForm from "./ConsultationForm";
import handleOpenPdf from "./handleOpenPdf";
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";

const ConsultationPage = ({ onPatientFinish }) => {
  const [consultations, setConsultations] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [versement, setVersement] = useState("");
  const { id: patientId } = useParams();
  const navigate = useNavigate();

  // Total price of consultations
  const totalPrice = consultations.reduce((sum, c) => sum + (c.price || 0), 0);

  const calculateAge = (dob) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  // Fetch consultations
  useEffect(() => {
    const fetchConsultations = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/consultations/patient/${patientId}`);
        setConsultations(res.data);
      } catch (err) {
        console.error("Error fetching consultations:", err);
      }
    };
    fetchConsultations();
  }, [patientId]);

  // Delete consultation
  const handleOpenConfirm = (id) => {
    setDeleteId(id);
    setOpenConfirm(true);
  };
  const handleCloseConfirm = () => {
    setDeleteId(null);
    setOpenConfirm(false);
  };
  const handleConfirmDelete = async () => {
    try {
      await axios.delete(`${API_BASE_URL}/consultations/${deleteId}`);
      setConsultations(prev => prev.filter(c => c.consultation_id !== deleteId));
      handleCloseConfirm();
    } catch (err) {
      console.error("Error deleting consultation:", err);
    }
  };

  // Add consultation
  const handleAdd = (newConsultation) => {
    setConsultations(prev => [...prev, newConsultation]);
  };

  // Add versement
  const handleAddVersement = async () => {
    const amount = parseFloat(versement);
    if (!isNaN(amount) && amount > 0) {
      try {
        // Add to payment table
        await axios.post(`${API_BASE_URL}/patients/${patientId}/versement`, { amount });
        setVersement("");
        // Refresh consultations to update total price
        const res = await axios.get(`${API_BASE_URL}/consultations/patient/${patientId}`);
        setConsultations(res.data);
      } catch (err) {
        console.error("Error adding versement:", err);
      }
    }
  };

  // Finish patient
  const handleFinish = async () => {
    try {
      await axios.put(`${API_BASE_URL}/patients/${patientId}/finish`);
      console.log("Patient finished!");
      if (onPatientFinish) onPatientFinish(patientId); // Notify parent to remove from waiting queue
      navigate(-1); // Optionally navigate back to waiting list
    } catch (err) {
      console.error("Error finishing patient:", err);
    }
  };

  return (
    <Box className="p-6 space-y-6">
      {/* Top row: Total Price left, Versement input, Finish right */}
      <Box className="flex justify-between mb-4 items-center gap-2">
        {/* Total Price button */}
        <Button
          variant="contained"
          startIcon={<CheckCircleIcon />}
          sx={{ backgroundColor: "#735a44", "&:hover": { backgroundColor: "#5a432c" }, color: "white" }}
        >
          {totalPrice} DA
        </Button>

        {/* Versement input + button */}
        <Box className="flex gap-2">
          <TextField
            type="number"
            value={versement}
            onChange={(e) => setVersement(e.target.value)}
            size="small"
            label="Ajouter Versement"
          />
          <Button
            variant="contained"
            sx={{ backgroundColor: "#735a44", "&:hover": { backgroundColor: "#5a432c" }, color: "white" }}
            onClick={handleAddVersement}
          >
            Add
          </Button>
        </Box>

        {/* Finish button */}
        <Button
          variant="contained"
          sx={{ backgroundColor: "#735a44", "&:hover": { backgroundColor: "#5a432c" }, color: "white" }}
          onClick={handleFinish}
        >
          Finish
        </Button>
      </Box>

      {/* Patient name */}
      <Typography variant="h3" className="text-[#735a44] mb-6 font-bold">
        {consultations.length > 0 
          ? `${consultations[0].patient_nom} ${consultations[0].patient_prenom}`
          : "Consultations"}
      </Typography>

      {/* Consultations table */}
      <TableContainer component={Paper} className="shadow-md">
       <Table>
 
 <TableHead sx={{ backgroundColor: 'white', borderBottom: '2px solid #735a44' }}>
  <TableRow>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Date</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Nom</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Prénom</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Age</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Description</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Treatment</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Price</TableCell>
    <TableCell sx={{ fontWeight: 'bold', fontSize: '25px', color: '#735a44' }}>Actions</TableCell>
  </TableRow>
</TableHead>



          <TableBody>
            {consultations.length > 0 ? consultations.map(c => (
              <TableRow key={c.consultation_id} hover>
                <TableCell>{new Date(c.consultation_date).toLocaleDateString()}</TableCell>
                <TableCell>{c.patient_nom}</TableCell>
                <TableCell>{c.patient_prenom}</TableCell>
                <TableCell>{calculateAge(c.patient_dob)}</TableCell>
                <TableCell>{c.diagnosis}</TableCell>
                <TableCell>{c.treatment}</TableCell>
                <TableCell>{c.price} DA</TableCell>
                <TableCell className="flex gap-2">
                  <IconButton sx={{ color: "#735a44" }}
                    onClick={() => handleOpenPdf(c)}  
                  >
                    <VisibilityIcon />
                  </IconButton>
                  <IconButton sx={{ color: "#ff4d4f" }} onClick={() => handleOpenConfirm(c.consultation_id)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-4">No consultations available.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add consultation button */}
      <Button
        variant="contained"
        sx={{ mt: 3, backgroundColor: "#735a44", "&:hover": { backgroundColor: "#5a432c" }, color: "white" }}
        onClick={() => setOpenForm(true)}
      >
        Add Consultation
      </Button>

      {/* Add consultation modal */}
      <Modal open={openForm} onClose={() => setOpenForm(false)}>
        <Box className="p-6 bg-white shadow-lg rounded-lg"
          sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "90%", maxWidth: 500 }}
        >
          <ConsultationForm patientId={patientId} onClose={() => setOpenForm(false)} onAdd={handleAdd} />
        </Box>
      </Modal>

      {/* Delete confirmation */}
      <Dialog open={openConfirm} onClose={handleCloseConfirm}>
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent>Are you sure you want to delete this consultation?</DialogContent>
        <DialogActions>
          <Button onClick={handleCloseConfirm}>Cancel</Button>
          <Button onClick={handleConfirmDelete} color="error">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ConsultationPage;

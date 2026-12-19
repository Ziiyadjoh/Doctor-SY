import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Box, Typography, Button, IconButton, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Modal, Dialog, DialogTitle, DialogContent, DialogActions
} from "@mui/material";
import ConsultationForm from "./ConsultationForm";
import handleOpenPdf from "./handleOpenPdf";
import api from "../api";
import { calculateAge } from "../utils/date";
import { CircleCheck, Eye, Plus, Trash2, WalletCards } from "lucide-react";

const createPaymentRequestKey = () => {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
  });
};

const ConsultationPage = ({ onPatientFinish, patientId: patientIdProp }) => {
  const [consultations, setConsultations] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [versement, setVersement] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const paymentRequestKey = useRef(null);
  const { id: patientIdFromRoute } = useParams();
  const patientId = patientIdProp || patientIdFromRoute;
  const navigate = useNavigate();

  const totalPrice = Number(consultations[0]?.balance_due_total || 0);


  // Fetch consultations
  useEffect(() => {
    const fetchConsultations = async () => {
      try {
        const res = await api.get(`/consultations/patient/${patientId}`);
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
    setDeleteError("");
    setOpenConfirm(true);
  };
  const handleCloseConfirm = () => {
    setDeleteId(null);
    setOpenConfirm(false);
  };
  const handleConfirmDelete = async () => {
    try {
      await api.delete(`/consultations/${deleteId}`);
      setConsultations(prev => prev.filter(c => c.consultation_id !== deleteId));
      handleCloseConfirm();
    } catch (err) {
      console.error("Error deleting consultation:", err);
      setDeleteError(err.response?.data?.error || "Could not archive this consultation.");
    }
  };

  // Add consultation
  const handleAdd = async () => {
    try {
      const res = await api.get(`/consultations/patient/${patientId}`);
      setConsultations(res.data);
    } catch (err) {
      console.error("Error refreshing consultations:", err);
    }
  };

  // Add versement
  const handleAddVersement = async () => {
    if (paymentSubmitting) return;
    const amount = versement.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setPaymentError("Enter a positive payment amount with at most two decimal places.");
      return;
    }

    setPaymentSubmitting(true);
    setPaymentError("");
    paymentRequestKey.current ||= createPaymentRequestKey();
    try {
      await api.post(`/patients/${patientId}/versement`, { amount, idempotencyKey: paymentRequestKey.current });
      paymentRequestKey.current = null;
      setVersement("");
      const res = await api.get(`/consultations/patient/${patientId}`);
      setConsultations(res.data);
    } catch (err) {
      setPaymentError(err.response?.data?.error || "Could not record payment. Please retry.");
    } finally {
      setPaymentSubmitting(false);
    }
  };

  // Finish patient
  const handleFinish = async () => {
    try {
      await api.put(`/patients/${patientId}/finish`);
      console.log("Patient finished!");
      if (onPatientFinish) onPatientFinish(patientId); // Notify parent to remove from waiting queue
      navigate(-1); // Optionally navigate back to waiting list
    } catch (err) {
      console.error("Error finishing patient:", err);
    }
  };

  return (
    <Box className="consultation-page">
      <div className="consultation-heading">
        <div>
          <span className="doctor-eyebrow">MEDICAL HISTORY</span>
          <Typography component="h2">
            {consultations.length > 0 ? consultations[0].patient_nom + " " + consultations[0].patient_prenom : "Consultation history"}
          </Typography>
          <p>{consultations.length} {consultations.length === 1 ? "consultation" : "consultations"} recorded for this patient.</p>
        </div>
        <div className="consultation-summary">
          <span className="consultation-summary-icon"><WalletCards size={17} /></span>
          <span><small>BALANCE DUE</small><strong>{Number(totalPrice).toLocaleString()} DA</strong></span>
        </div>
      </div>

      <div className="consultation-toolbar">
        <div className="consultation-payment-form">
          <TextField type="number" value={versement} onChange={(event) => { setVersement(event.target.value); setPaymentError(""); }} size="small" label="Add a payment" inputProps={{ min: 0.01, max: totalPrice, step: 0.01 }} disabled={paymentSubmitting || totalPrice <= 0} />
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={handleAddVersement} disabled={paymentSubmitting || totalPrice <= 0}>{paymentSubmitting ? "Recording…" : "Add payment"}</Button>
        </div>
        {paymentError && <p role="alert" className="text-red-600">{paymentError}</p>}
        <Button variant="outlined" className="consultation-finish-button" startIcon={<CircleCheck size={17} />} onClick={handleFinish}>Finish patient</Button>
      </div>

      <TableContainer component={Paper} className="consultation-table-container">
        <Table className="consultation-table">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell><TableCell>Patient</TableCell><TableCell>Age</TableCell><TableCell>Description</TableCell><TableCell>Treatment</TableCell><TableCell>Price</TableCell><TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {consultations.length > 0 ? consultations.map((consultation) => (
              <TableRow key={consultation.consultation_id} hover>
                <TableCell>{new Date(consultation.consultation_date).toLocaleDateString()}</TableCell>
                <TableCell>{consultation.patient_nom} {consultation.patient_prenom}</TableCell>
                <TableCell>{calculateAge(consultation.patient_dob)}</TableCell>
                <TableCell>{consultation.diagnosis || "—"}</TableCell>
                <TableCell>{consultation.treatment || "—"}</TableCell>
                <TableCell><strong>{Number(consultation.price || 0).toLocaleString()} DA</strong></TableCell>
                <TableCell>
                  <IconButton aria-label="View consultation" sx={{ color: "#147d78" }} onClick={() => handleOpenPdf(consultation)}><Eye size={17} /></IconButton>
                  <IconButton aria-label="Delete consultation" sx={{ color: "#a24e55" }} onClick={() => handleOpenConfirm(consultation.consultation_id)}><Trash2 size={17} /></IconButton>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow><TableCell colSpan={7} className="consultation-empty-cell">No consultations available yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Button className="consultation-add-button" variant="contained" startIcon={<Plus size={17} />} onClick={() => setOpenForm(true)}>Add consultation</Button>

      <Modal open={openForm} onClose={() => setOpenForm(false)}>
        <Box className="p-6 bg-white shadow-lg rounded-lg" sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "90%", maxWidth: 500 }}>
          <ConsultationForm patientId={patientId} onClose={() => setOpenForm(false)} onAdd={handleAdd} />
        </Box>
      </Modal>

      <Dialog open={openConfirm} onClose={handleCloseConfirm}>
        <DialogTitle>Archive consultation?</DialogTitle>
        <DialogContent>
          Only consultations with no outstanding balance can be archived. The clinical record will be retained.
          {deleteError && <p role="alert" className="text-red-600">{deleteError}</p>}
        </DialogContent>
        <DialogActions><Button onClick={handleCloseConfirm}>Cancel</Button><Button onClick={handleConfirmDelete} color="error">Archive</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

export default ConsultationPage;

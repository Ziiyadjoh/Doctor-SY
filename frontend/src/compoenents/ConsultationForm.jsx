import React, { useState } from "react";
import { Box, TextField, Button, Typography } from "@mui/material";
import api from "../api";

const ConsultationForm = ({ patientId, onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    age: "",
    description: "",
    notes: "",
    price: "",
    treatment: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!/^\d+(?:\.\d{1,2})?$/.test(formData.price) || Number(formData.price) < 0) {
      setSubmitError("Enter a non-negative price with at most two decimal places.");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      await api.post("/AddConsultation", {
        ...formData,
        patients_id: patientId,
      });
      if (onAdd) onAdd();
      onClose();
    } catch (err) {
      console.error("Error adding consultation:", err);
      setSubmitError(err.response?.data?.error || "Could not save this consultation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} className="p-6 bg-white shadow-lg rounded-lg space-y-4" sx={{ width: "100%", maxWidth: 500 }}>
      <Typography variant="h5" className="text-[#147d78] font-bold">New Consultation</Typography>

      <TextField fullWidth label="Nom" name="nom" value={formData.nom} onChange={handleChange} />
      <TextField fullWidth label="Prénom" name="prenom" value={formData.prenom} onChange={handleChange} required />
      <TextField fullWidth type="number" label="Age" name="age" value={formData.age} onChange={handleChange} />
      <TextField fullWidth label="Description" name="description" value={formData.description} onChange={handleChange} />
      <TextField fullWidth label="Notes" name="notes" value={formData.notes} onChange={handleChange} multiline rows={3} />
      <TextField fullWidth type="number" label="Price" name="price" value={formData.price} onChange={handleChange} inputProps={{ min: 0, step: 0.01 }} required />
      <TextField fullWidth label="Treatment" name="treatment" value={formData.treatment} onChange={handleChange} />

      {submitError && <Typography role="alert" color="error">{submitError}</Typography>}

      <Box className="flex justify-end gap-2">
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={submitting} variant="contained" sx={{ backgroundColor: "#147d78", "&:hover": { backgroundColor: "#0d625f" }, color: "white" }}>
          {submitting ? "Saving…" : "Add"}
        </Button>
      </Box>
    </Box>
  );
};

export default ConsultationForm;

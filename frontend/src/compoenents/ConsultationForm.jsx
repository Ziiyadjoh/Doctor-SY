import React, { useState } from "react";
import { Box, TextField, Button, Typography } from "@mui/material";
import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";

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

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE_URL}/AddConsultation`, {
        ...formData,
        patients_id: patientId,
      });
      onAdd(response.data);
      onClose();
    } catch (err) {
      console.error("Error adding consultation:", err);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} className="p-6 bg-white shadow-lg rounded-lg space-y-4" sx={{ width: "100%", maxWidth: 500 }}>
      <Typography variant="h5" className="text-[#735a44] font-bold">New Consultation</Typography>

      <TextField fullWidth onClick={()=> console.log(patientId)} label="Nom" name="nom" value={formData.nom} onChange={handleChange} required />
      <TextField fullWidth label="Prénom" name="prenom" value={formData.prenom} onChange={handleChange} required />
      <TextField fullWidth type="number" label="Age" name="age" value={formData.age} onChange={handleChange} required />
      <TextField fullWidth label="Description" name="description" value={formData.description} onChange={handleChange} />
      <TextField fullWidth label="Notes" name="notes" value={formData.notes} onChange={handleChange} multiline rows={3} />
      <TextField fullWidth type="number" label="Price" name="price" value={formData.price} onChange={handleChange} required />
      <TextField fullWidth label="Treatment" name="treatment" value={formData.treatment} onChange={handleChange} />

      <Box className="flex justify-end gap-2">
        <Button variant="outlined" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" sx={{ backgroundColor: "#735a44", "&:hover": { backgroundColor: "#5a432c" }, color: "white" }}>
          Add
        </Button>
      </Box>
    </Box>
  );
};

export default ConsultationForm;

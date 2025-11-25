import React, { useState } from 'react';
import axios from 'axios';
import { IconButton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const FormulaireRdv = ({ onSubmit, onBack }) => {
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    date_naissance: '',
    telephone: '',
    prestation: '',
    dateRdv: ''
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" }); // clear individual error on typing
  };

  const validate = () => {
    const newErrors = {};

    // Age validation
    const birth = new Date(formData.date_naissance);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    if (!formData.date_naissance) newErrors.date_naissance = "Date de naissance requise.";
    else if (age < 18) newErrors.date_naissance = "L'utilisateur doit avoir au moins 18 ans.";

    // Appointment date validation
    const rdvDate = new Date(formData.dateRdv);
    today.setHours(0,0,0,0);
    rdvDate.setHours(0,0,0,0);
    if (!formData.dateRdv) newErrors.dateRdv = "Date de RDV requise.";
    else if (rdvDate <= today) newErrors.dateRdv = "La date du rendez-vous doit être postérieure à aujourd'hui.";

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('http://localhost:5000/appointments', {
        nom: formData.nom,
        prenom: formData.prenom,
        telephone: formData.telephone,
        dob: formData.date_naissance,
        date_rdv: formData.dateRdv,
        duree_prevue: 30,
        motif: formData.prestation
      });

      // Notify parent component (optional)
      if (onSubmit) onSubmit(formData);

      // Reset form for next input
      setFormData({
        nom: '',
        prenom: '',
        date_naissance: '',
        telephone: '',
        prestation: '',
        dateRdv: ''
      });
      setErrors({});
    } catch (err) {
      console.error(err);
      setErrors({ submit: "Erreur lors de l'ajout du rendez-vous." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30'>
      <form
        className="w-full max-w-3xl mx-auto z-50 bg-white rounded-xl shadow-lg p-7 flex flex-col gap-4 relative"
        onSubmit={handleSubmit}
      >
        {typeof onBack === 'function' && (
          <IconButton
            aria-label="back"
            onClick={onBack}
            sx={{ position: 'absolute', top: 5, left: 5 }}
          >
            <ArrowBackIcon />
          </IconButton>
        )}

        <h2 className="text-2xl font-bold text-[#735a44] mb-2">Formulaire de RDV</h2>

        {/* Nom */}
        <label className="font-semibold text-[#735a44]">Nom</label>
        <input name="nom" value={formData.nom} onChange={handleChange} className="p-1 rounded border" required />
        {errors.nom && <p className="text-red-500 text-sm">{errors.nom}</p>}

        {/* Prénom */}
        <label className="font-semibold text-[#735a44]">Prénom</label>
        <input name="prenom" value={formData.prenom} onChange={handleChange} className="p-1 rounded border" required />
        {errors.prenom && <p className="text-red-500 text-sm">{errors.prenom}</p>}

        {/* Date de naissance */}
        <label className="font-semibold text-[#735a44]">Date de naissance</label>
        <input type="date" name="date_naissance" value={formData.date_naissance} onChange={handleChange} className="p-1 rounded border" required />
        {errors.date_naissance && <p className="text-red-500 text-sm">{errors.date_naissance}</p>}

        {/* Téléphone */}
        <label className="font-semibold text-[#735a44]">Téléphone</label>
        <input name="telephone" value={formData.telephone} onChange={handleChange} className="p-1 rounded border" required />
        {errors.telephone && <p className="text-red-500 text-sm">{errors.telephone}</p>}

        {/* Prestation */}
        <label className="font-semibold text-[#735a44]">Service</label>
        <input name="prestation" value={formData.prestation} onChange={handleChange} className="p-1 rounded border" required />
        {errors.prestation && <p className="text-red-500 text-sm">{errors.prestation}</p>}

        {/* Date de RDV */}
        <label className="font-semibold text-[#735a44]">Date de RDV</label>
        <input type="date" name="dateRdv" value={formData.dateRdv} onChange={handleChange} className="p-1 rounded border" required />
        {errors.dateRdv && <p className="text-red-500 text-sm">{errors.dateRdv}</p>}

        {errors.submit && <p className="text-red-500 font-semibold">{errors.submit}</p>}

        <button type="submit" disabled={submitting} className="bg-[#735a44] text-white py-2 rounded hover:bg-[#5a432c]">
          {submitting ? 'En cours...' : 'Valider'}
        </button>
      </form>
    </div>
  );
};

export default FormulaireRdv;

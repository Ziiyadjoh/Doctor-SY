import React, { useState } from 'react';
import api from '../api';
import { formatDateInputValue, parseDateOnly } from '../utils/date';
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
  const todayDate = formatDateInputValue();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" }); // clear individual error on typing
  };

  const validate = () => {
    const newErrors = {};

    // Age validation
    const birth = parseDateOnly(formData.date_naissance);
    const today = parseDateOnly(todayDate);
    if (!formData.date_naissance) newErrors.date_naissance = "Date de naissance requise.";
    else if (!birth || birth > today) newErrors.date_naissance = "Date de naissance invalide.";

    const rdvDate = parseDateOnly(formData.dateRdv);
    if (!formData.dateRdv) newErrors.dateRdv = "Date de RDV requise.";
    else if (!rdvDate || formData.dateRdv < todayDate) newErrors.dateRdv = "La date du rendez-vous ne peut pas être dans le passé.";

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
      await api.post('/appointments', {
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
      setErrors({ submit: err.response?.data?.error || "Erreur lors de l'ajout du rendez-vous." });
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

        <h2 className="text-2xl font-bold text-[#147d78] mb-2">Formulaire de RDV</h2>

        {/* Nom */}
        <label className="font-semibold text-[#147d78]">Nom</label>
        <input name="nom" value={formData.nom} onChange={handleChange} className="p-1 rounded border" required />
        {errors.nom && <p className="text-red-500 text-sm">{errors.nom}</p>}

        {/* Prénom */}
        <label className="font-semibold text-[#147d78]">Prénom</label>
        <input name="prenom" value={formData.prenom} onChange={handleChange} className="p-1 rounded border" required />
        {errors.prenom && <p className="text-red-500 text-sm">{errors.prenom}</p>}

        {/* Date de naissance */}
        <label className="font-semibold text-[#147d78]">Date de naissance</label>
        <input type="date" name="date_naissance" value={formData.date_naissance} onChange={handleChange} className="p-1 rounded border" required />
        {errors.date_naissance && <p className="text-red-500 text-sm">{errors.date_naissance}</p>}

        {/* Téléphone */}
        <label className="font-semibold text-[#147d78]">Téléphone</label>
        <input name="telephone" value={formData.telephone} onChange={handleChange} className="p-1 rounded border" required />
        {errors.telephone && <p className="text-red-500 text-sm">{errors.telephone}</p>}

        {/* Prestation */}
        <label className="font-semibold text-[#147d78]">Service</label>
        <input name="prestation" value={formData.prestation} onChange={handleChange} className="p-1 rounded border" required />
        {errors.prestation && <p className="text-red-500 text-sm">{errors.prestation}</p>}

        {/* Date de RDV */}
        <label className="font-semibold text-[#147d78]">Date de RDV</label>
        <input type="date" name="dateRdv" value={formData.dateRdv} min={todayDate} onChange={handleChange} className="p-1 rounded border" required />
        {errors.dateRdv && <p className="text-red-500 text-sm">{errors.dateRdv}</p>}

        {errors.submit && <p role="alert" className="text-red-500 font-semibold">{errors.submit}</p>}

        <button type="submit" disabled={submitting} className="bg-[#147d78] text-white py-2 rounded hover:bg-[#0d625f]">
          {submitting ? 'En cours...' : 'Valider'}
        </button>
      </form>
    </div>
  );
};

export default FormulaireRdv;

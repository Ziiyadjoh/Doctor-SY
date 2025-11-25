import React, { useState } from "react";
import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";

const FormulePatient = ({ onSubmit, onBack }) => {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    dob: "",
    telephone: "",
    adresse: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(""); // <-- state for confirmation

  // Update state on input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      await axios.post(`${API_BASE_URL}/addToWaitingQeue`, formData);

      // notify parent
      if (onSubmit) onSubmit(formData);

      // Show confirmation message
      setSuccessMessage("✅ Patient ajouté avec succès !");
      setTimeout(() => setSuccessMessage(""), 3000); // disappear after 3 seconds

      // reset form
      setFormData({
        nom: "",
        prenom: "",
        dob: "",
        telephone: "",
        adresse: "",
      });

    } catch (error) {
      console.error(error);
      } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md relative"
      >
        <h2 className="text-2xl font-bold mb-6 text-[#735a44]">
          Ajouter un Patient
        </h2>

        {successMessage && (
          <div className="bg-green-100 text-green-800 p-2 rounded mb-4 text-center">
            {successMessage}
          </div>
        )}

        <div className="mb-4">
          <label className="block mb-1 font-semibold">Nom</label>
          <input
            type="text"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 font-semibold">Prénom</label>
          <input
            type="text"
            name="prenom"
            value={formData.prenom}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 font-semibold">Date de naissance</label>
          <input
            type="date"
            name="dob"
            value={formData.dob}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 font-semibold">Téléphone</label>
          <input
            type="text"
            name="telephone"
            value={formData.telephone}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div className="mb-6">
          <label className="block mb-1 font-semibold">Adresse</label>
          <input
            type="text"
            name="adresse"
            value={formData.adresse}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div className="flex justify-between">
          <button
            type="button"
            onClick={onBack}
            className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400"
          >
            Retour
          </button>
          <button
            type="submit"
            className="bg-[#735a44] text-white px-6 py-2 rounded-lg shadow hover:bg-[#5a432c] font-semibold"
            disabled={submitting}
          >
            {submitting ? "Ajout..." : "Ajouter"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FormulePatient;

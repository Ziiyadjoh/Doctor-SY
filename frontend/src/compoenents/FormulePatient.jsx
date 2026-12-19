import React, { useRef, useState } from "react";
import api from "../api";

const FormulePatient = ({ onSubmit, onBack }) => {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    dob: "",
    telephone: "",
    adresse: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const submitLock = useRef(false);

  // Update state on input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle form submit
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    setErrorMessage("");
    try {
      await api.post("/addToWaitingQeue", formData);
      if (onSubmit) onSubmit(formData);
      setSuccessMessage("Patient ajouté avec succès !");
      setFormData({ nom: "", prenom: "", dob: "", telephone: "", adresse: "" });
    } catch (error) {
      const status = error.response?.status;
      const queueNumber = error.response?.data?.queueNumber;
      if (status === 409) {
        setErrorMessage("Ce patient est déjà dans la file d’attente" + (queueNumber ? " (position " + queueNumber + ")" : "") + ".");
      } else {
        setErrorMessage(error.response?.data?.error || "Impossible d’ajouter ce patient. Vérifiez les informations et réessayez.");
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md relative"
      >
        <h2 className="text-2xl font-bold mb-6 text-[#147d78]">
          Ajouter un Patient
        </h2>

        {errorMessage && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{errorMessage}</div>}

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
            onChange={(event) => { setErrorMessage(""); handleChange(event); }}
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
            onChange={(event) => { setErrorMessage(""); handleChange(event); }}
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
            onChange={(event) => { setErrorMessage(""); handleChange(event); }}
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
            onChange={(event) => { setErrorMessage(""); handleChange(event); }}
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
            onChange={(event) => { setErrorMessage(""); handleChange(event); }}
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
            className="bg-[#147d78] text-white px-6 py-2 rounded-lg shadow hover:bg-[#0d625f] font-semibold"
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

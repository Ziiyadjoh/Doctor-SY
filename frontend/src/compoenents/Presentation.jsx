import React from 'react';

const Presentation = () => (
  <div className=" bg-[#dbcdc2] mt-0" style={{
    background: 'linear-gradient(to bottom, rgba(243,235,229,0.95) 0%, rgba(243,235,229,0.7) 100%)',
    minHeight: '',
  }}>
        <div className="max-w-2xl mx-auto mt-0 bg-white/80 rounded-xl shadow-lg p-10 text-center">
      <h1 className="text-4xl font-bold text-[#735a44] mb-6">Bienvenue au Cabinet LA PERLE</h1>
      <p className="text-lg text-[#735a44] mb-1">
        Ce tableau de bord vous permet de gérer facilement les patients et les rendez-vous de votre cabinet médical.
      </p>
      <p className="text-md text-[#735a44] mb-2">
        - Ajoutez et consultez les patients
        <br />- Organisez les rendez-vous
        <br />- Gérez la file d'attente pour une expérience fluide et efficace
      </p>
      <p className="text-md text-[#735a44] mt-4">
        <strong>Optimisez votre gestion médicale avec une interface moderne et intuitive.</strong>
      </p>
    </div>
  </div>
);

export default Presentation;

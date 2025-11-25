import React from 'react';
import ListeAppointmnts from './ListeAppointments';
import ListePatients from './ListePatients';
import FormulaireRdv from './FormulaireRdv';
import FormulePatient from './FormulePatient';
import Presentation from "./Presentation";

const InterfaceRec = () => {
  const [showPatients, setShowPatients] = React.useState(false);
  const [showAppointments, setShowAppointments] = React.useState(false);
  const [patients, setPatients] = React.useState([]);
  const [showFormPatient, setShowFormPatient] = React.useState(false);
  const [showFormRdv, setShowFormRdv] = React.useState(false);
  
  // Add keys to force form re-rendering when needed
  const [patientFormKey, setPatientFormKey] = React.useState(0);
  const [rdvFormKey, setRdvFormKey] = React.useState(0);

  // FIXED: Replace window functions with proper React navigation
  React.useEffect(() => {
    // Clean up any existing window functions that might be causing conflicts
    delete window.onPatientsClick;
    delete window.onAppointmentsClick;
    
    // If you absolutely need window functions (for external calls), use this safer approach:
    window.onPatientsClick = () => {
      // Reset forms before navigation
      resetAllForms();
      setShowPatients(true);
    };
    
    window.onAppointmentsClick = () => {
      // Reset forms before navigation  
      resetAllForms();
      setShowAppointments(true);
    };
    
    return () => {
      // Proper cleanup
      delete window.onPatientsClick;
      delete window.onAppointmentsClick;
    };
  }, []);

  // Function to reset all forms and clear any blocked states
  const resetAllForms = () => {
    // Force form re-render by changing keys
    setPatientFormKey(prev => prev + 1);
    setRdvFormKey(prev => prev + 1);
    
    // Close any open forms
    setShowFormPatient(false);
    setShowFormRdv(false);
    
    // Electron-specific: Force clear all form elements
    setTimeout(() => {
      const forms = document.querySelectorAll('form');
      forms.forEach(form => {
        form.reset();
        
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
          input.value = '';
          input.disabled = false;
          input.readOnly = false;
          input.style.pointerEvents = 'auto';
          input.style.userSelect = 'auto';
          
          // Force focus cycle to unblock Electron inputs
          input.focus();
          input.blur();
          
          // Dispatch events to update React state
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
    }, 100);
  };

  const handleAddPatient = () => {
    resetAllForms(); // Reset before opening new form
    setShowFormPatient(true);
  };

  const handleAddAppointment = () => {
    resetAllForms(); // Reset before opening new form
    setShowFormRdv(true);
  };

  const handleFormPatientSubmit = (data) => {
    setPatients([...patients, { id: patients.length + 1, ...data }]);
    
    // Reset form after successful submission
    setTimeout(() => {
      setPatientFormKey(prev => prev + 1);
    }, 500);
  };

  const handleFormRdvSubmit = (data) => {
    // Add appointment logic here if needed
    
    // Reset form after successful submission
    setTimeout(() => {
      setRdvFormKey(prev => prev + 1);
    }, 500);
  };

  const handleClosePatients = () => {
    setShowPatients(false);
    resetAllForms();
  };

  const handleCloseAppointments = () => {
    setShowAppointments(false);
    resetAllForms();
  };

  const handleClosePatientForm = () => {
    setShowFormPatient(false);
    setPatientFormKey(prev => prev + 1); // Force fresh form
  };

  const handleCloseRdvForm = () => {
    setShowFormRdv(false);
    setRdvFormKey(prev => prev + 1); // Force fresh form
  };

  return (
    
      <div className="relative min-h-100vh bg-[#dbcdc2]" style={{
        background: 'linear-gradient(to bottom, rgba(243,235,229,0.95) 0%, rgba(243,235,229,0.7) 100%)',
        minHeight: '100vh',
      }}>
            <Presentation  />

        {showPatients && (
          <ListePatients 
            onClose={handleClosePatients} 
            onAddPatient={handleAddPatient} 
          />
        )}
        
        {showAppointments && (
          <ListeAppointmnts 
            onClose={handleCloseAppointments} 
            onAdd={handleAddAppointment} 
          />
        )}
        
          {/* {showFormRdv && (
            <FormulaireRdv 
              key={rdvFormKey} // Force fresh form
              onSubmit={handleFormRdvSubmit} 
              onBack={handleCloseRdvForm} 
            />
          )} */}
        
        {/* {showFormPatient && (
          <FormulePatient 
            key={patientFormKey} // Force fresh form
            onSubmit={handleFormPatientSubmit} 
            onBack={handleClosePatientForm} 
          />
        )} */}
      </div>
    
  );
};

export default InterfaceRec;
import jsPDF from "jspdf";
import "jspdf-autotable";

const handleOpenPdf = (consultation) => {
  try {
    const doc = new jsPDF();
    
    const calculateAge = (dob) => {
      if (!dob) return "";
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
      return age;
    };

    // ========================
    // HEADER
    // ========================
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");

    // Médecin (à gauche)
    doc.text("Dr ziyad aldjahmani", 20, 15);
    doc.setFont("helvetica", "normal");
    doc.text("Médecin Généraliste", 20, 22);
    doc.text("Tél: 01 23 45 67 89", 20, 29);

    // Cabinet (à droite)
    doc.setFont("helvetica", "bold");
    doc.text("LA PERLE  Babahessen", 190, 15, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text("Centre Beauty", 190, 22, { align: "right" });
    doc.text("12 Rue de la Santé, Babahassen ALger", 190, 29, { align: "right" });

    // Ligne de séparation
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    // ========================
    // TITLE
    // ========================
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Consultation Summary", 105, 45, { align: "center" });

    // Ligne horizontale sous le titre
    doc.setLineWidth(0.5);
    doc.line(20, 50, 190, 50);

    // ========================
    // Patient Info Section
    // ========================
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Patient Information", 20, 60);

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Nom: ${consultation.patient_nom || 'N/A'}`, 20, 70);
    doc.text(`Prénom: ${consultation.patient_prenom || 'N/A'}`, 20, 80);
    doc.text(`Age: ${calculateAge(consultation.patient_dob)}`, 20, 90);

    const consultationDate = consultation.consultation_date || consultation.date || "";
    doc.text(`Date: ${consultationDate ? new Date(consultationDate).toLocaleDateString() : "N/A"}`, 20, 100);
    doc.text(`Price: ${consultation.price || "0"} DA`, 20, 110);

    // ========================
    // Treatment / Diagnosis Section
    // ========================
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Treatment / Diagnosis", 20, 125);

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(consultation.diagnosis || "N/A", 20, 135, { maxWidth: 170 });

    // ========================
    // Optional Notes
    // ========================
    if (consultation.notes) {
      doc.setFont("helvetica", "bold");
      doc.text("Notes:", 20, 150);
      doc.setFont("helvetica", "normal");
      doc.text(consultation.treatment || consultation.notes, 20, 160, { maxWidth: 170 });
    }

    // ========================
    // Borders
    // ========================
    doc.setLineWidth(0.2);
    doc.rect(15, 55, 180, 65); // Patient Info box
    doc.rect(15, 120, 180, 50); // Treatment / Diagnosis box

    // ========================
    // Footer
    // ========================
    const today = new Date().toLocaleDateString();
    doc.setFont("helvetica", "italic");
    doc.setFontSize(11);
    doc.text(`Fait le : ${today}`, 190, 280, { align: "right" });

    // ========================
    // FIXED OUTPUT FOR ELECTRON
    // ========================
    const fileName = `Consultation_${consultation.patient_nom || 'Patient'}_${new Date().toISOString().slice(0,10)}.pdf`;
    
    // This will work in Electron - saves to Downloads folder
    doc.save(fileName);
    
    console.log(`PDF saved: ${fileName}`);
    
  } catch (error) {
    console.error("Error generating PDF:", error);
    alert("Erreur lors de la génération du PDF: " + error.message);
  }
};

export default handleOpenPdf;
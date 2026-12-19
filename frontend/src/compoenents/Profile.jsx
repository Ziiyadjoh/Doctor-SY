import React, { useEffect, useState } from "react";
import { Tabs, Tab, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";
import { ArrowLeft, History, WalletCards, ReceiptText } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import ConsultationPage from "./ConsultationPage";
import api from "../api";

const Profile = () => {
  const [tabIndex, setTabIndex] = useState(0);
  const [payments, setPayments] = useState([]);
  const navigate = useNavigate();
  const { id: patientId } = useParams();
  const paymentTotal = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

  useEffect(() => {
    if (tabIndex !== 1 || !patientId) return;
    const fetchPayments = async () => {
      try {
        const res = await api.get("/payments/patient/" + patientId);
        setPayments(res.data);
      } catch (err) {
        console.error("Error fetching payments:", err);
      }
    };
    fetchPayments();
  }, [tabIndex, patientId]);

  return (
    <div className="patient-profile-page">
      <div className="patient-profile-inner">
        <header className="patient-profile-header">
          <button type="button" className="patient-back-button" onClick={() => navigate(-1)} aria-label="Back to patients"><ArrowLeft size={18} /></button>
          <div><span className="doctor-eyebrow">PATIENT RECORD</span><Typography component="h1" className="patient-profile-title">Patient profile</Typography><p>Consultation history and payment information.</p></div>
        </header>
        <section className="patient-profile-panel">
          <Tabs value={tabIndex} onChange={(event, nextIndex) => setTabIndex(nextIndex)} className="patient-profile-tabs" aria-label="Patient profile sections">
            <Tab icon={<History size={17} />} iconPosition="start" label="Consultations" />
            <Tab icon={<WalletCards size={17} />} iconPosition="start" label="Payments" />
          </Tabs>
          {tabIndex === 0 && <ConsultationPage patientId={patientId} />}
          {tabIndex === 1 && (
            <div className="patient-payments-content">
              <div className="patient-payment-summary"><span className="patient-payment-icon"><ReceiptText size={20} /></span><span><small>TOTAL PAYMENTS</small><strong>{paymentTotal.toLocaleString()} DA</strong></span><span className="patient-payment-count">{payments.length} {payments.length === 1 ? "payment" : "payments"}</span></div>
              <div className="patient-payment-table-heading"><div><h2>Payment history</h2><p>Recorded payments for this patient.</p></div></div>
              <TableContainer component={Paper} className="patient-table-container">
                <Table>
                  <TableHead><TableRow><TableCell>Date</TableCell><TableCell>Amount</TableCell><TableCell>Notes</TableCell></TableRow></TableHead>
                  <TableBody>
                    {payments.length > 0 ? payments.map((payment) => (
                      <TableRow key={payment.payment_id}><TableCell>{new Date(payment.payment_date).toLocaleDateString()}</TableCell><TableCell><strong>{Number(payment.amount || 0).toLocaleString()} DA</strong></TableCell><TableCell>{payment.notes || "—"}</TableCell></TableRow>
                    )) : <TableRow><TableCell colSpan={3} className="patient-table-empty">No payments recorded yet.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Profile;

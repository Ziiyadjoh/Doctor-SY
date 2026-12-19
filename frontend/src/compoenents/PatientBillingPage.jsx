import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ReceiptText, WalletCards } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";

const createPaymentRequestKey = () => {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
  });
};

const PatientBillingPage = () => {
  const { id: patientId } = useParams();
  const navigate = useNavigate();
  const [billing, setBilling] = useState(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const paymentRequestKey = useRef(null);
  const balanceDue = Number(billing?.balanceDue || 0);

  const fetchBilling = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/patients/${patientId}/billing`);
      setBilling(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Impossible de charger les paiements du patient.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchBilling();
  }, [fetchBilling]);

  const handlePayment = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const value = amount.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0) {
      setError("Saisissez un montant positif avec deux décimales maximum.");
      return;
    }
    if (Number(value) > balanceDue) {
      setError("Le paiement dépasse le solde restant.");
      return;
    }

    setSubmitting(true);
    setError("");
    paymentRequestKey.current ||= createPaymentRequestKey();
    try {
      await api.post(`/patients/${patientId}/versement`, {
        amount: value,
        idempotencyKey: paymentRequestKey.current,
      });
      paymentRequestKey.current = null;
      setAmount("");
      await fetchBilling();
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Impossible d’enregistrer le paiement. Vous pouvez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="patient-profile-page">
      <div className="patient-profile-inner">
        <header className="patient-profile-header">
          <button type="button" className="patient-back-button" onClick={() => navigate(-1)} aria-label="Retour">
            <ArrowLeft size={18} />
          </button>
          <div>
            <span className="doctor-eyebrow">PAIEMENTS PATIENT</span>
            <h1>{billing?.patient ? `${billing.patient.nom} ${billing.patient.prenom}` : "Paiements"}</h1>
            <p>Consultation notes are not available in this payment view.</p>
          </div>
        </header>

        <section className="patient-profile-panel">
          {loading && <p role="status">Chargement des paiements…</p>}
          {error && <p role="alert" className="text-red-600">{error}</p>}
          {!loading && billing && (
            <>
              <div className="patient-payment-summary">
                <span className="patient-payment-icon"><WalletCards size={20} /></span>
                <span><small>SOLDE RESTANT</small><strong>{balanceDue.toLocaleString()} DA</strong></span>
                <span className="patient-payment-count">{billing.payments.length} paiement(s)</span>
              </div>

              <form className="consultation-payment-form" onSubmit={handlePayment}>
                <label htmlFor="staff-payment-amount">Montant du paiement</label>
                <input
                  id="staff-payment-amount"
                  type="number"
                  min="0.01"
                  max={balanceDue}
                  step="0.01"
                  value={amount}
                  onChange={(event) => {
                    if (event.target.value !== amount) paymentRequestKey.current = null;
                    setAmount(event.target.value);
                    setError("");
                  }}
                  disabled={submitting || balanceDue <= 0}
                  required
                />
                <button type="submit" disabled={submitting || loading || balanceDue <= 0}>
                  {submitting ? "Enregistrement…" : "Enregistrer le paiement"}
                </button>
              </form>

              <div className="patient-payment-table-heading">
                <div><h2>Historique des paiements</h2><p>Les paiements restent associés au dossier du patient.</p></div>
                <ReceiptText size={20} />
              </div>
              <div className="patient-table-container">
                <table>
                  <thead><tr><th>Date</th><th>Montant</th><th>Note</th></tr></thead>
                  <tbody>
                    {billing.payments.length ? billing.payments.map((payment) => (
                      <tr key={payment.payment_id}>
                        <td>{new Date(payment.payment_date).toLocaleString()}</td>
                        <td><strong>{Number(payment.amount).toLocaleString()} DA</strong></td>
                        <td>{payment.notes || "—"}</td>
                      </tr>
                    )) : <tr><td colSpan="3">Aucun paiement enregistré.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default PatientBillingPage;

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await api.post("/auth/login", { username: email, password });
      localStorage.setItem("authToken", response.data.token);
      localStorage.setItem("authUser", JSON.stringify(response.data.user));
      navigate(response.data.user.role === "admin" ? "/home1" : "/home2");
    } catch (err) {
      setError(err.response?.data?.error || "Impossible de se connecter. Vérifiez la configuration du serveur.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-card" aria-label="Connexion au cabinet">
        <div className="login-aside">
          <div className="login-brand">
            <img src={process.env.PUBLIC_URL + "/logo.svg"} alt="Cabinet Doctor Sy" />
          </div>
          <div className="login-aside-copy">
            <span className="login-kicker">CABINET MÉDICAL DOCTOR SY</span>
            <h1>Le soin commence par une organisation sereine.</h1>
            <p>Retrouvez vos patients, consultations et rendez-vous dans un espace simple et clair.</p>
          </div>
          <div className="login-aside-footer">
            <span className="login-status-dot" /> Votre espace de travail, en un seul endroit
          </div>
          <div className="login-orb login-orb-one" />
          <div className="login-orb login-orb-two" />
        </div>

        <div className="login-form-panel">
          <div className="login-mobile-brand">
            <img src={process.env.PUBLIC_URL + "/logo.svg"} alt="Cabinet Doctor Sy" />
          </div>
          <div className="login-heading">
            <span className="login-form-kicker">BON RETOUR</span>
            <h2>Connectez-vous</h2>
            <p>Entrez vos identifiants pour accéder à votre espace.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="login-email">Identifiant</label>
              <input
                id="login-email"
                name="email"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setError(""); }}
                placeholder="Votre identifiant"
                required
              />
            </div>
            <div className="login-field">
              <label htmlFor="login-password">Mot de passe</label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => { setPassword(event.target.value); setError(""); }}
                placeholder="Votre mot de passe"
                required
              />
            </div>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={submitting}>
              {submitting ? "Connexion…" : "Accéder à mon espace"} <span aria-hidden="true">→</span>
            </button>
          </form>
          <p className="login-help">Une difficulté pour vous connecter ? Contactez votre administrateur.</p>
        </div>
      </section>
    </main>
  );
}

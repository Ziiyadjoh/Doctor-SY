import React from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Sparkles,
  Stethoscope,
  UsersRound,
  History,
} from "lucide-react";

const Presentation = ({ onOpenPatients, onOpenAppointments, onOpenHistory }) => (
  <div className="reception-page">
    <div className="reception-content">
      <section className="reception-hero">
        <div className="reception-hero-copy">
          <div className="reception-hero-badge"><Sparkles size={14} /> ESPACE ACCUEIL</div>
          <h1>Une journée bien organisée <span>commence ici.</span></h1>
          <p>Gérez les rendez-vous et accueillez vos patients depuis un espace simple, clair et pensé pour votre cabinet.</p>
          <div className="reception-hero-actions">
            <button type="button" className="reception-primary-action" onClick={onOpenAppointments}>
              <CalendarDays size={17} /> Rendez-vous <ArrowUpRight size={16} />
            </button>
            <button type="button" className="reception-secondary-action" onClick={onOpenPatients}>
              <UsersRound size={17} /> Patients
            </button>
          </div>
          <div className="reception-hero-meta">
            <span><Clock3 size={15} /> Votre accueil, bien coordonné</span>
            <span className="reception-meta-separator" />
            <span>Cabinet Doctor Sy</span>
          </div>
        </div>
        <div className="reception-hero-visual" aria-hidden="true">
          <div className="reception-visual-ring reception-ring-one" />
          <div className="reception-visual-ring reception-ring-two" />
          <div className="reception-visual-center"><Stethoscope size={42} strokeWidth={1.6} /></div>
          <div className="reception-float-card reception-float-card-top">
            <span className="reception-float-icon"><CalendarDays size={17} /></span>
            <span><strong>Rendez-vous</strong><small>Planning du cabinet</small></span>
          </div>
          <div className="reception-float-card reception-float-card-bottom">
            <span className="reception-live-dot" /> Organisation simplifiée
          </div>
        </div>
      </section>

      <section className="reception-shortcuts" aria-labelledby="reception-shortcuts-title">
        <div className="reception-section-heading">
          <div>
            <span className="reception-kicker">VOS OUTILS</span>
            <h2 id="reception-shortcuts-title">Accès rapides</h2>
          </div>
          <p>Les actions essentielles de votre accueil.</p>
        </div>
        <div className="reception-action-grid">
          <button type="button" className="reception-action-card" onClick={onOpenAppointments}>
            <span className="reception-action-icon reception-icon-calendar"><CalendarDays size={21} strokeWidth={1.8} /></span>
            <span className="reception-action-copy">
              <small>PLANNING</small>
              <strong>Rendez-vous</strong>
              <span>Consulter et organiser les rendez-vous du cabinet.</span>
            </span>
            <span className="reception-action-arrow"><ArrowUpRight size={19} /></span>
          </button>
          <button type="button" className="reception-action-card" onClick={onOpenPatients}>
            <span className="reception-action-icon reception-icon-patients"><UsersRound size={21} strokeWidth={1.8} /></span>
            <span className="reception-action-copy">
              <small>ACCUEIL</small>
              <strong>Patients en attente</strong>
              <span>Ouvrir la file d’attente et retrouver les patients.</span>
            </span>
            <span className="reception-action-arrow"><ArrowUpRight size={19} /></span>
          </button>
          <button type="button" className="reception-action-card" onClick={onOpenHistory}>
            <span className="reception-action-icon reception-icon-calendar"><History size={21} strokeWidth={1.8} /></span>
            <span className="reception-action-copy">
              <small>HISTORIQUE</small>
              <strong>Historique quotidien</strong>
              <span>Retrouver les rendez-vous et visites par jour.</span>
            </span>
            <span className="reception-action-arrow"><ArrowUpRight size={19} /></span>
          </button>
        </div>
      </section>
    </div>
  </div>
);

export default Presentation;

import { useEffect, useRef, useState } from 'react';
import { CONTACT_CONFIG, MAILTO_HREF, NAV_LINKS } from '../data/siteConfig';
import './Footer.css';

export const Footer = () => {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_CONFIG.email);
      setCopied(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2200);
    } catch {
      window.location.href = MAILTO_HREF;
    }
  };

  return (
    <footer id="contacto" className="footer-section">
      <div className="cyber-container">
        {/* Direct Contact Section */}
        <div className="contact-cta-block">
          <div className="contact-cta-copy">
            <p className="section-eyebrow">// CONTACTO</p>
            <h2 className="contact-cta-title">¿Tienes un proyecto en mente?</h2>
            <p className="contact-cta-desc">
              Habla directo con el equipo técnico sobre tu idea, el alcance y
              los tiempos. Sin formularios largos ni intermediarios.
            </p>
          </div>

          <div className="contact-channels-grid">
            <a
              href={CONTACT_CONFIG.calendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-channel-card primary"
            >
              <div className="channel-card-top">
                <span className="channel-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="4" width="18" height="17" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                </span>
                <span className="channel-badge">Recomendado</span>
              </div>
              <h3>Agendar reunión</h3>
              <p>30 minutos para revisar tu proyecto y definir los próximos pasos.</p>
              <span className="channel-action">Elegir horario →</span>
            </a>

            <a
              href={CONTACT_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-channel-card"
            >
              <div className="channel-card-top">
                <span className="channel-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </span>
                <span className="channel-meta">Respuesta rápida</span>
              </div>
              <h3>WhatsApp</h3>
              <p>Escríbenos si tienes una duda puntual o buscas una cotización rápida.</p>
              <span className="channel-action">Abrir chat →</span>
            </a>

            <div className="contact-channel-card email-card">
              <div className="channel-card-top">
                <span className="channel-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <button
                  type="button"
                  className="copy-email-btn"
                  onClick={handleCopyEmail}
                >
                  {copied ? 'Copiado ✓' : 'Copiar correo'}
                </button>
              </div>
              <h3>Correo electrónico</h3>
              <p className="email-address">{CONTACT_CONFIG.email}</p>
              <a href={MAILTO_HREF} className="channel-action">
                Enviar correo →
              </a>
            </div>
          </div>
        </div>

        {/* Footer Brand & Links Bar */}
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#hero" className="footer-brand-name">
              RELICWARE<span className="dot-red">.</span>
            </a>
            <p className="footer-status">
              <span className="status-indicator" aria-hidden="true" />
              {CONTACT_CONFIG.availabilityLabel}
            </p>
          </div>

          <nav className="footer-nav" aria-label="Navegación del pie de página">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="footer-nav-link">
                {item.label}
              </a>
            ))}
            <a
              href={CONTACT_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-nav-link"
            >
              GitHub ↗
            </a>
          </nav>
        </div>

        <div className="footer-bottom">
          <div>
            © {new Date().getFullYear()} Relicware. Todos los derechos reservados.
          </div>
          <div className="footer-tagline">
            Software a medida · IA · Cloud
          </div>
        </div>
      </div>
    </footer>
  );
};

import { MasterCore } from './MasterCore';
import './Hero.css';

export const Hero = () => {
  return (
    <section id="hero" className="hero-section">
      {/* Subtle Architectural Grid & Ambient Crimson Glow */}
      <div className="hero-bg-grid" aria-hidden="true" />
      <div className="hero-bg-glow" aria-hidden="true" />

      <div className="cyber-container hero-content">
        {/* Left Column: Value Proposition */}
        <div className="hero-text-col">
          <p className="hero-protocol-text">
            // INGENIERÍA DE SOFTWARE
          </p>

          <h1 className="hero-title">
            RELICWARE<span className="hero-title-dot">.</span>
          </h1>

          <p className="hero-subtitle">
            Software a medida hecho para{' '}
            <span>durar y escalar.</span>
          </p>

          <p className="hero-desc">
            Desarrollamos aplicaciones web, apps móviles, sistemas internos y
            automatizaciones con IA. Código claro, arquitectura sólida y
            plataformas confiables desde el primer día.
          </p>

          <div className="hero-actions">
            <a href="#contacto" className="corpo-button primary">
              Iniciar proyecto
            </a>
            <a href="#servicios" className="corpo-button">
              Ver servicios
            </a>
          </div>

          <ul className="hero-highlights" aria-label="Principios clave">
            <li>Trato directo con ingenieros</li>
            <li>Avances cada semana</li>
            <li>De la idea al lanzamiento</li>
          </ul>
        </div>

        {/* Right Column: Interactive 3D Engineering Core */}
        <div className="hero-visual-col">
          <MasterCore />
        </div>
      </div>

      {/* Subtle Technical Axis Marker */}
      <div className="hero-side-lines" aria-hidden="true">
        <div className="hero-side-line-bar" />
        <span className="hero-side-text">RELICWARE // ENG</span>
      </div>
    </section>
  );
};

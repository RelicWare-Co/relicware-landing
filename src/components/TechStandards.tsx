import { NetworkStream } from './NetworkStream';
import { ENGINEERING_STANDARDS, TECH_STACK } from '../data/siteConfig';
import './TechStandards.css';

export const TechStandards = () => {
  return (
    <section id="estandar" className="standards-section">
      <NetworkStream />
      <div className="cyber-container standards-content">
        <div className="standards-header">
          <p className="section-eyebrow">// ESTÁNDARES Y STACK</p>
          <h2 className="standards-title">Tecnología probada en producción</h2>
        </div>

        <div className="standards-metrics-grid">
          {ENGINEERING_STANDARDS.map((item) => (
            <article key={item.label} className="standard-metric-card">
              <div className="standard-metric-value">{item.metric}</div>
              <h3 className="standard-metric-label">{item.label}</h3>
              <p className="standard-metric-detail">{item.detail}</p>
            </article>
          ))}
        </div>

        <div className="stack-bar" aria-label="Stack tecnológico principal">
          <span className="stack-bar-label">Stack principal</span>
          <ul className="stack-list">
            {TECH_STACK.map((tech) => (
              <li key={tech} className="stack-badge">
                {tech}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

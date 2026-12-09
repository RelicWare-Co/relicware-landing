import { BENEFITS_LIST } from '../data/siteConfig';
import './Benefits.css';

export const Benefits = () => {
  return (
    <section id="beneficios" className="benefits-section">
      <div className="benefits-red-line" aria-hidden="true" />

      <div className="cyber-container benefits-container">
        <p className="section-eyebrow">// POR QUÉ RELICWARE</p>
        <h2 className="benefits-title">Cómo trabajamos</h2>

        <div className="benefits-grid">
          {BENEFITS_LIST.map((item) => (
            <article key={item.number} className="benefit-item">
              <div
                className={`benefit-number ${item.accent ? 'highlight' : ''}`}
                aria-hidden="true"
              >
                {item.number}
              </div>
              <div className="benefit-content">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

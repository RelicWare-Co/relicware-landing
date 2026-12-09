import { OverseerCore } from './OverseerCore';
import { SERVICES_LIST } from '../data/siteConfig';
import './Services.css';

export const Services = () => {
  return (
    <section id="servicios" className="services-section">
      <OverseerCore />

      <div className="cyber-container services-content">
        <div className="services-header">
          <p className="section-eyebrow">// SERVICIOS</p>
          <h2 className="services-title">Lo que construimos</h2>
          <p className="services-intro">
            Trabajamos todo el ciclo del software: arquitectura, diseño,
            desarrollo y puesta en producción.
          </p>
        </div>

        <div className="services-grid">
          {SERVICES_LIST.map((service) => (
            <article
              key={service.id}
              className={`corpo-card service-card ${
                service.featured ? 'highlight' : ''
              } ${service.span === 'wide' ? 'span-wide' : 'span-standard'}`}
            >
              <div className="service-card-meta">
                <span className="service-code">{service.code}</span>
                <span className="service-category">{service.category}</span>
              </div>

              <h3>{service.title}</h3>
              <p className="service-desc">{service.description}</p>

              <ul className="service-features">
                {service.capabilities.map((capability) => (
                  <li key={capability} className="service-feature">
                    <span className="service-bullet" aria-hidden="true">
                      ▪
                    </span>
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

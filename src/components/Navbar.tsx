import { useEffect, useState } from 'react';
import { NAV_LINKS } from '../data/siteConfig';
import './Navbar.css';

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <header className="navbar">
      <nav className="cyber-container navbar-container" aria-label="Navegación principal">
        <a href="#hero" className="navbar-brand" onClick={() => setIsOpen(false)}>
          <span className="navbar-logo-mark" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none" className="navbar-logo-svg">
              <polygon
                points="18,2 32,10 32,26 18,34 4,26 4,10"
                stroke="#e60000"
                strokeWidth="2"
                fill="rgba(230, 0, 0, 0.1)"
              />
              <polygon
                points="18,9 26,13.5 26,22.5 18,27 10,22.5 10,13.5"
                fill="#e60000"
              />
            </svg>
          </span>
          <span className="navbar-title">RELICWARE</span>
        </a>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={isOpen}
          aria-controls="primary-nav-links"
        >
          {isOpen ? '✕' : '☰'}
        </button>

        <ul id="primary-nav-links" className={`navbar-links ${isOpen ? 'open' : ''}`}>
          {NAV_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="navbar-link"
                onClick={() => setIsOpen(false)}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href="#contacto"
              className="navbar-cta"
              onClick={() => setIsOpen(false)}
            >
              Contacto
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
};

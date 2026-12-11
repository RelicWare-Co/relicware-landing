import { useState } from 'react';
import { CONTACT_CONFIG, MAILTO_HREF } from '../data/siteConfig';
import { pioneerAudio } from '../audio/pioneerAudio';
import { CdMechanismCanvas } from './CdMechanismCanvas';

export interface MotorizedFlapProps {
  open: boolean;
  reducedMotion: boolean;
  onClose: () => void;
}

export const MotorizedFlap = ({ open, reducedMotion, onClose }: MotorizedFlapProps) => {
  const [ejected, setEjected] = useState(false);

  const handleEjectToggle = () => {
    pioneerAudio.playBeep('servo');
    setEjected((prev) => !prev);
  };

  return (
    <div
      className={`motorized-flap-drawer ${open ? 'is-open' : ''}`}
      aria-hidden={!open}
    >
      <div className="flap-chassis-bay">
        {/* TOP FACTORY CAUTION & SERIAL PLATE */}
        <div className="flap-chassis-header">
          <div className="flap-header-left">
            <span className="flap-security-led" aria-hidden="true" />
            <span className="flap-silk-title">DEH-R6400 // INTERNAL CD TRANSPORT</span>
          </div>
          <span className="flap-silk-warn">
            CLASS 1 LASER PRODUCT · 780nm OPTICAL PICKUP · DO NOT TOUCH LENS
          </span>
        </div>

        {/* LIVE MECHANICAL OPTICAL DRIVE CANVAS */}
        <div className="flap-mech-viewport">
          <CdMechanismCanvas
            open={open}
            ejected={ejected}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* IP-BUS HARDWARE TERMINAL JACK STRIP (Replaces generic SaaS links) */}
        <div className="flap-terminal-deck">
          <div className="flap-terminal-label">
            <span>IP-BUS / EXT TERMINAL PORTS</span>
            <small>DIRECT INTERFACE · RELICWARE</small>
          </div>

          <div className="flap-terminal-grid">
            <a
              href={CONTACT_CONFIG.calendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flap-port-jack is-primary"
              tabIndex={open ? 0 : -1}
            >
              <span className="port-pin">PIN-01</span>
              <strong>CAL.COM</strong>
              <small>AGENDAR REUNIÓN ↗</small>
            </a>

            <a
              href={CONTACT_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flap-port-jack"
              tabIndex={open ? 0 : -1}
            >
              <span className="port-pin">PIN-02</span>
              <strong>WHATSAPP</strong>
              <small>CHAT DIRECTO ↗</small>
            </a>

            <a
              href={MAILTO_HREF}
              className="flap-port-jack"
              tabIndex={open ? 0 : -1}
            >
              <span className="port-pin">PIN-03</span>
              <strong>MAIL-TX</strong>
              <small>{CONTACT_CONFIG.email}</small>
            </a>

            <a
              href={CONTACT_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flap-port-jack"
              tabIndex={open ? 0 : -1}
            >
              <span className="port-pin">PIN-04</span>
              <strong>GITHUB</strong>
              <small>RELICWARE-CO ↗</small>
            </a>
          </div>
        </div>

        {/* BOTTOM EXPOSED INNER CHASSIS SERVICE BAR */}
        <div className="flap-service-bar">
          <div className="flap-service-left">
            <span className="flap-reset-pin" title="Factory Reset Pinhole">
              <i aria-hidden="true" /> RESET
            </span>
            <span className="flap-serial">S/N RW-2026-P6400</span>
          </div>

          <div className="flap-service-actions">
            <button
              type="button"
              className={`flap-hw-btn ${ejected ? 'is-active' : ''}`}
              onClick={handleEjectToggle}
              tabIndex={open ? 0 : -1}
            >
              ⏏ {ejected ? 'INSERTAR CD-R' : 'EXPULSAR CD-R'}
            </button>
            <button
              type="button"
              className="flap-hw-btn is-close"
              onClick={onClose}
              tabIndex={open ? 0 : -1}
            >
              ▲ CERRAR CARÁTULA [OPEN]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

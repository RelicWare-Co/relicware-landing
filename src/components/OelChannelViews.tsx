import { useEffect, useRef, useState } from 'react';
import {
  BENEFITS_LIST,
  CONTACT_CONFIG,
  ENGINEERING_STANDARDS,
  HERO_HIGHLIGHTS,
  MAILTO_HREF,
  OEL_MODES,
  SERVICES_LIST,
  TECH_STACK,
  type ChannelId,
  type OelModeId,
} from '../data/siteConfig';
import { OelBannerCanvas } from './OelBannerCanvas';

export interface OelChannelViewsProps {
  channel: ChannelId;
  activeServiceIdx: number;
  oelMode: OelModeId;
  musicEnabled: boolean;
  reverse: boolean;
  reducedMotion: boolean;
  onSelectChannel: (id: ChannelId) => void;
  onSelectService: (idx: number) => void;
  onSelectOelMode: (mode: OelModeId) => void;
  onToggleMusic: () => void;
  onToggleReverse: () => void;
}

export const OelChannelViews = ({
  channel,
  activeServiceIdx,
  oelMode,
  musicEnabled,
  reverse,
  reducedMotion,
  onSelectChannel,
  onSelectService,
  onSelectOelMode,
  onToggleMusic,
  onToggleReverse,
}: OelChannelViewsProps) => {
  const [copied, setCopied] = useState(false);
  const [selectedStackIdx, setSelectedStackIdx] = useState<number>(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_CONFIG.email);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = MAILTO_HREF;
    }
  };

  /* =========================================================================
     PRESET 1: INICIO — Pure Pioneer DEH-P6400 OEL Dot-Matrix Brand Screen
     ========================================================================= */
  if (channel === 'inicio') {
    return (
      <div className="oel-screen oel-screen-inicio">
        <OelBannerCanvas
          title="RELICWARE"
          segReadout="ENG"
          badgeLabel="ONLINE"
          badgeTone="aqua"
          showWave
          reverse={reverse}
          reducedMotion={reducedMotion}
        />

        {/* Inverted Pioneer OEL Sub-Header Bar */}
        <div className="oel-inv-bar">
          <span className="oel-inv-bar-main">
            SOFTWARE A MEDIDA HECHO PARA DURAR Y ESCALAR
          </span>
          <span className="oel-inv-bar-tag">● DISPONIBLES</span>
        </div>

        {/* Crisp OEL Phosphor Spec Copy */}
        <p className="oel-mono-copy">
          Desarrollamos aplicaciones web, apps móviles, sistemas internos y
          automatizaciones con IA. Código claro, arquitectura sólida y
          plataformas confiables desde el primer día.
        </p>

        {/* Authentic Pioneer 3-Row Ruled Spec Menu */}
        <ul className="oel-menu-list" aria-label="Principios clave">
          {HERO_HIGHLIGHTS.map((item, idx) => (
            <li key={item} className="oel-menu-row">
              <span className="oel-row-idx">0{idx + 1}</span>
              <span className="oel-row-sep" aria-hidden="true">
                ▸
              </span>
              <span className="oel-row-text">{item}</span>
              <span className="oel-row-meta" aria-hidden="true">
                OK
              </span>
            </li>
          ))}
        </ul>

        {/* Pioneer Flush Soft-Key Bar */}
        <div className="oel-softkey-bar">
          <button
            type="button"
            className="oel-softkey is-inverted"
            onClick={() => onSelectChannel('contacto')}
          >
            ▶ INICIAR PROYECTO
          </button>
          <button
            type="button"
            className="oel-softkey"
            onClick={() => onSelectChannel('servicios')}
          >
            ≡ SERVICIOS [05]
          </button>
          <button
            type="button"
            className="oel-softkey"
            onClick={() => onSelectChannel('estandar')}
          >
            STACK &amp; SLA
          </button>
        </div>
      </div>
    );
  }

  /* =========================================================================
     PRESET 2: SERVICIOS — Pioneer Multi-CD CD-TEXT Track List & Inspector
     ========================================================================= */
  if (channel === 'servicios') {
    const active = SERVICES_LIST[activeServiceIdx] ?? SERVICES_LIST[0];
    const avgLoad =
      active.loadProfile.reduce((acc, v) => acc + v, 0) / active.loadProfile.length;

    return (
      <div className="oel-screen oel-screen-servicios">
        <OelBannerCanvas
          title="SERVICIOS"
          segReadout={`T-${active.code}`}
          badgeLabel={active.bitrate}
          badgeTone={active.featured ? 'amber' : 'cyan'}
          meterLevel={avgLoad}
          reverse={reverse}
          reducedMotion={reducedMotion}
        />

        {/* Pioneer CD-TEXT Title Strip */}
        <div className="oel-inv-bar">
          <span className="oel-inv-bar-main">
            CD-TEXT {active.code}/05 ▸ {active.title.toUpperCase()}
          </span>
          <div className="oel-inv-nav">
            <button
              type="button"
              className="oel-inv-step"
              onClick={() =>
                onSelectService(
                  (activeServiceIdx - 1 + SERVICES_LIST.length) % SERVICES_LIST.length,
                )
              }
              aria-label="Servicio anterior"
            >
              ◀
            </button>
            <button
              type="button"
              className="oel-inv-step"
              onClick={() => onSelectService((activeServiceIdx + 1) % SERVICES_LIST.length)}
              aria-label="Siguiente servicio"
            >
              ▶
            </button>
          </div>
        </div>

        {/* 2-Column Pioneer Multi-CD Track List + Active Track Readout */}
        <div className="oel-cd-layout">
          <div className="oel-cd-tracklist" role="tablist" aria-label="Lista de servicios">
            {SERVICES_LIST.map((srv, idx) => {
              const isSelected = idx === activeServiceIdx;
              return (
                <button
                  key={srv.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`oel-cd-track-row ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectService(idx)}
                >
                  <span className="oel-cd-arrow" aria-hidden="true">
                    {isSelected ? '▶' : ' '}
                  </span>
                  <span className="oel-cd-num">{srv.code}</span>
                  <span className="oel-cd-cat">{srv.category}</span>
                  <span className="oel-cd-freq">{srv.freq}</span>
                </button>
              );
            })}
          </div>

          <div className="oel-cd-inspector" role="tabpanel">
            <div className="oel-inspector-meta">
              <span>FREQ {active.freq} MHz</span>
              <span>SPEC {active.bitrate}</span>
              {active.featured ? <span className="oel-amber-flag">★ PRIORITY</span> : null}
            </div>

            <p className="oel-mono-copy is-compact">{active.description}</p>

            <ul className="oel-cap-list">
              {active.capabilities.map((cap, i) => (
                <li key={cap}>
                  <span className="oel-cap-num">0{i + 1}</span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>

            <div className="oel-softkey-bar is-tight">
              <button
                type="button"
                className="oel-softkey is-inverted"
                onClick={() => onSelectChannel('contacto')}
              >
                ▶ COTIZAR TRK {active.code}
              </button>
              <button
                type="button"
                className="oel-softkey"
                onClick={() => onSelectChannel('estandar')}
              >
                VER STACK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     PRESET 3: ESTÁNDAR — Pioneer SYS SPEC Telemetry Matrix + Memory Bank
     ========================================================================= */
  if (channel === 'estandar') {
    const activeTech = TECH_STACK[selectedStackIdx] ?? TECH_STACK[0];
    return (
      <div className="oel-screen oel-screen-estandar">
        <OelBannerCanvas
          title="ESTANDAR"
          segReadout="99.9%"
          badgeLabel="PROD SPEC"
          badgeTone="aqua"
          reverse={reverse}
          reducedMotion={reducedMotion}
        />

        <div className="oel-inv-bar">
          <span className="oel-inv-bar-main">TECNOLOGÍA PROBADA EN PRODUCCIÓN</span>
          <span className="oel-inv-bar-tag">
            BUS {activeTech.band}-{activeTech.freq}
          </span>
        </div>

        {/* Sharp Ruled 2x2 Telemetry Spec Table */}
        <div className="oel-spec-table">
          {ENGINEERING_STANDARDS.map((item) => {
            const litSegs = Math.round(item.level * 14);
            return (
              <article key={item.label} className="oel-spec-cell">
                <div className="oel-spec-head">
                  <strong className="oel-spec-metric">{item.metric}</strong>
                  <span className="oel-spec-code">{item.code}</span>
                </div>
                <h3 className="oel-spec-title">{item.label}</h3>
                <p className="oel-spec-desc">{item.detail}</p>
                <div className="oel-seg-strip" aria-hidden="true">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <span
                      key={i}
                      className={`oel-seg-tick ${i < litSegs ? 'is-on' : ''} ${i >= 11 ? 'is-amber' : ''}`}
                    />
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* Pioneer Tuner Memory Bank (M01–M09) */}
        <div className="oel-memory-bank">
          <div className="oel-bank-header">
            <span>STACK PRINCIPAL // MEMORY BANK 01–09</span>
            <span className="oel-bank-lock">LOCK: {activeTech.name.toUpperCase()}</span>
          </div>
          <div className="oel-bank-grid" role="list">
            {TECH_STACK.map((tech, idx) => (
              <button
                key={tech.name}
                type="button"
                className={`oel-bank-cell ${selectedStackIdx === idx ? 'is-active' : ''}`}
                onClick={() => setSelectedStackIdx(idx)}
              >
                <span className="oel-bank-idx">M{tech.freq}</span>
                <span className="oel-bank-name">{tech.name}</span>
                <span className="oel-bank-band">{tech.band}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     PRESET 4: ENFOQUE — Pioneer 4-Channel SFEQ Method Matrix
     ========================================================================= */
  if (channel === 'enfoque') {
    return (
      <div className="oel-screen oel-screen-enfoque">
        <OelBannerCanvas
          title="ENFOQUE"
          segReadout="4-CH"
          badgeLabel="METODO"
          badgeTone="cyan"
          reverse={reverse}
          reducedMotion={reducedMotion}
        />

        <div className="oel-inv-bar">
          <span className="oel-inv-bar-main">POR QUÉ RELICWARE // CÓMO TRABAJAMOS</span>
          <button
            type="button"
            className="oel-inv-action"
            onClick={() => onSelectChannel('contacto')}
          >
            ▶ CONTACTO
          </button>
        </div>

        <div className="oel-quad-matrix">
          {BENEFITS_LIST.map((item) => (
            <article
              key={item.number}
              className={`oel-quad-cell ${item.accent ? 'is-amber' : ''}`}
            >
              <div className="oel-quad-bar">
                <span className="oel-quad-num">CH-{item.number}</span>
                <span className="oel-quad-code">{item.code}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    );
  }

  /* =========================================================================
     PRESET 5: CONTACTO — Pioneer IP-BUS Direct Transmission Terminal
     ========================================================================= */
  if (channel === 'contacto') {
    return (
      <div className="oel-screen oel-screen-contacto">
        <OelBannerCanvas
          title="CONTACTO"
          segReadout="TX-ON"
          badgeLabel="IP-BUS"
          badgeTone="amber"
          showWave
          reverse={reverse}
          reducedMotion={reducedMotion}
        />

        <div className="oel-inv-bar">
          <span className="oel-inv-bar-main">
            ¿TIENES UN PROYECTO EN MENTE? — CANAL DIRECTO
          </span>
          <span className="oel-inv-bar-tag">● {CONTACT_CONFIG.availabilityLabel.toUpperCase()}</span>
        </div>

        <p className="oel-mono-copy is-compact">
          Habla directo con el equipo técnico sobre tu idea, alcance y tiempos.
          Sin formularios largos ni intermediarios.
        </p>

        {/* 3 Ruled Pioneer IP-BUS Transmission Channels */}
        <div className="oel-tx-list">
          <div className="oel-tx-row is-primary">
            <div className="oel-tx-id">
              <strong>TX-01</strong>
              <span>CAL.COM</span>
            </div>
            <div className="oel-tx-body">
              <div className="oel-tx-title">
                Agendar reunión <em className="oel-amber-flag">[RECOMENDADO]</em>
              </div>
              <p>30 minutos para revisar tu proyecto y definir los próximos pasos.</p>
            </div>
            <a
              href={CONTACT_CONFIG.calendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="oel-softkey is-inverted"
            >
              ▶ HORARIO ↗
            </a>
          </div>

          <div className="oel-tx-row">
            <div className="oel-tx-id">
              <strong>TX-02</strong>
              <span>WHATSAPP</span>
            </div>
            <div className="oel-tx-body">
              <div className="oel-tx-title">
                WhatsApp directo <em className="oel-aqua-flag">[RESPUESTA RÁPIDA]</em>
              </div>
              <p>Escríbenos si tienes una duda puntual o buscas una cotización rápida.</p>
            </div>
            <a
              href={CONTACT_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="oel-softkey"
            >
              ▶ ABRIR CHAT ↗
            </a>
          </div>

          <div className="oel-tx-row">
            <div className="oel-tx-id">
              <strong>TX-03</strong>
              <span>MAIL</span>
            </div>
            <div className="oel-tx-body">
              <div className="oel-tx-title">{CONTACT_CONFIG.email}</div>
              <p>Correo directo con el equipo de ingeniería.</p>
            </div>
            <div className="oel-tx-multi-btn">
              <button type="button" className="oel-softkey" onClick={handleCopyEmail}>
                {copied ? 'COPIADO ✓' : 'COPIAR'}
              </button>
              <a href={MAILTO_HREF} className="oel-softkey">
                ▶ ENVIAR
              </a>
            </div>
          </div>
        </div>

        <div className="oel-terminal-foot">
          <span>© {new Date().getFullYear()} RELICWARE · SOFTWARE · IA · CLOUD</span>
          <a
            href={CONTACT_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="oel-foot-link"
          >
            GITHUB.COM/RELICWARE-CO ↗
          </a>
        </div>
      </div>
    );
  }

  /* =========================================================================
     PRESET 6: FULL OEL DEMO TOOLBAR (Sharp Pioneer Soft-Keys)
     ========================================================================= */
  return (
    <div className="oel-demo-toolbar">
      <div className="oel-demo-modes" role="group" aria-label="Modos Organic EL">
        {OEL_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`oel-softkey is-demo ${oelMode === m.id ? 'is-inverted' : ''}`}
            onClick={() => onSelectOelMode(m.id)}
          >
            <span>{m.code}</span> {m.label}
          </button>
        ))}
      </div>
      <div className="oel-demo-quick">
        <button
          type="button"
          className={`oel-softkey is-demo ${musicEnabled ? 'is-inverted' : ''}`}
          onClick={onToggleMusic}
        >
          {musicEnabled ? '● SYNTH: ON' : '○ SYNTH: OFF'}
        </button>
        <button
          type="button"
          className={`oel-softkey is-demo ${reverse ? 'is-inverted' : ''}`}
          onClick={onToggleReverse}
        >
          {reverse ? '● REV: ON' : '○ REV'}
        </button>
      </div>
    </div>
  );
};

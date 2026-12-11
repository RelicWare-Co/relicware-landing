import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EQ_PRESETS,
  ILLUM_THEMES,
  OEL_MODES,
  RADIO_CHANNELS,
  SERVICES_LIST,
  type ChannelId,
  type OelModeId,
} from '../data/siteConfig';
import { pioneerAudio } from '../audio/pioneerAudio';
import { TopVfdHeaderCanvas } from './TopVfdHeaderCanvas';
import { OelCinemaCanvas } from './OelCinemaCanvas';
import { BottomMeterCanvas } from './BottomMeterCanvas';
import { RotaryKnob } from './RotaryKnob';
import { MotorizedFlap } from './MotorizedFlap';
import { OelChannelViews } from './OelChannelViews';
import './HeadUnit.css';

const DIM_STEPS = [1.0, 0.84, 0.68] as const;

export const HeadUnit = () => {
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [powerOn, setPowerOn] = useState(true);
  const [channelId, setChannelId] = useState<ChannelId>('inicio');
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [oelModeIdx, setOelModeIdx] = useState(0); // 0 = Legendary Dolphins!
  const [eqIdx, setEqIdx] = useState(0); // Powerful
  const [loud, setLoud] = useState(true);
  const [attenuated, setAttenuated] = useState(false);
  const [volume, setVolume] = useState(42);
  const [reverse, setReverse] = useState(false);
  const [cinemaOverride, setCinemaOverride] = useState(false);
  const [dimIdx, setDimIdx] = useState(0);
  const [illumIdx, setIllumIdx] = useState(0);
  const [flapOpen, setFlapOpen] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(false);

  // Brief Pioneer ignition lamp-test sweep on initial mount
  const [lampTest, setLampTest] = useState(() => !reducedMotion);
  const [bootProgress, setBootProgress] = useState(0);

  // Transient authentic Pioneer OSD message (e.g. "EQ : SUPER BASS", "VOL 46")
  const [osdMessage, setOsdMessage] = useState<string | null>(null);
  const osdTimerRef = useRef<number | null>(null);

  const channel = useMemo(
    () => RADIO_CHANNELS.find((c) => c.id === channelId) ?? RADIO_CHANNELS[0],
    [channelId],
  );
  const oelMode = OEL_MODES[oelModeIdx] ?? OEL_MODES[0];
  const eq = EQ_PRESETS[eqIdx] ?? EQ_PRESETS[0];
  const illum = ILLUM_THEMES[illumIdx] ?? ILLUM_THEMES[0];
  const activeService = SERVICES_LIST[activeServiceIdx] ?? SERVICES_LIST[0];
  const fullCinema = channelId === 'demo' || cinemaOverride;

  const flashOsd = useCallback((msg: string) => {
    setOsdMessage(msg);
    if (osdTimerRef.current !== null) window.clearTimeout(osdTimerRef.current);
    osdTimerRef.current = window.setTimeout(() => {
      setOsdMessage(null);
    }, 1650);
  }, []);

  // Track prefers-reduced-motion dynamically
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Initial 1.1s Pioneer Lamp Test sweep
  useEffect(() => {
    if (!lampTest) return;
    const start = performance.now();
    const duration = 1050;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setBootProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setLampTest(false);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [lampTest]);

  // Keep Web Audio engine synchronized with tone controls
  useEffect(() => {
    pioneerAudio.setState({ volume, attenuated, loud, eq });
  }, [volume, attenuated, loud, eq]);

  useEffect(() => {
    return () => {
      if (osdTimerRef.current !== null) window.clearTimeout(osdTimerRef.current);
      pioneerAudio.setMusicEnabled(false);
    };
  }, []);

  // ---- Control Handlers ----
  const selectChannel = useCallback(
    (id: ChannelId) => {
      if (!powerOn) setPowerOn(true);
      pioneerAudio.playBeep('band');
      setCinemaOverride(false);
      setChannelId(id);
      const target = RADIO_CHANNELS.find((c) => c.id === id);
      if (target) {
        flashOsd(`P${target.preset} : ${target.shortLabel}  [${target.freq}]`);
      }
    },
    [powerOn, flashOsd],
  );

  const handleSourceCycle = useCallback(() => {
    if (!powerOn) {
      setPowerOn(true);
      pioneerAudio.playBeep('power');
      flashOsd('POWER ON // RELICWARE DEH-R6400');
      return;
    }
    const idx = RADIO_CHANNELS.findIndex((c) => c.id === channelId);
    const next = RADIO_CHANNELS[(idx + 1) % RADIO_CHANNELS.length];
    selectChannel(next.id);
  }, [powerOn, channelId, selectChannel, flashOsd]);

  const handlePowerToggle = useCallback(() => {
    pioneerAudio.playBeep('power');
    setPowerOn((prev) => {
      const next = !prev;
      if (!next) {
        pioneerAudio.setMusicEnabled(false);
        setMusicEnabled(false);
        setFlapOpen(false);
      } else {
        flashOsd('RELICWARE DEH-R6400 // READY');
      }
      return next;
    });
  }, [flashOsd]);

  const handleSeek = useCallback(
    (dir: -1 | 1) => {
      if (!powerOn) return;
      pioneerAudio.playBeep('tap');
      if (channelId === 'servicios') {
        const nextIdx = (activeServiceIdx + dir + SERVICES_LIST.length) % SERVICES_LIST.length;
        setActiveServiceIdx(nextIdx);
        flashOsd(`CD TRK ${SERVICES_LIST[nextIdx].code} : ${SERVICES_LIST[nextIdx].category}`);
        return;
      }
      const idx = RADIO_CHANNELS.findIndex((c) => c.id === channelId);
      const next = RADIO_CHANNELS[(idx + dir + RADIO_CHANNELS.length) % RADIO_CHANNELS.length];
      setCinemaOverride(false);
      setChannelId(next.id);
      flashOsd(`SEEK ${dir > 0 ? '▶' : '◀'} ${next.shortLabel} ${next.freq}`);
    },
    [powerOn, channelId, activeServiceIdx, flashOsd],
  );

  const handleCycleOelMode = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('confirm');
    const nextIdx = (oelModeIdx + 1) % OEL_MODES.length;
    setOelModeIdx(nextIdx);
    flashOsd(OEL_MODES[nextIdx].osdTitle);
  }, [powerOn, oelModeIdx, flashOsd]);

  const handleSelectOelMode = useCallback(
    (id: OelModeId) => {
      if (!powerOn) return;
      pioneerAudio.playBeep('tap');
      const idx = OEL_MODES.findIndex((m) => m.id === id);
      if (idx >= 0) {
        setOelModeIdx(idx);
        flashOsd(OEL_MODES[idx].osdTitle);
      }
    },
    [powerOn, flashOsd],
  );

  const handleCycleEq = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    const nextIdx = (eqIdx + 1) % EQ_PRESETS.length;
    setEqIdx(nextIdx);
    flashOsd(`EEQ : ${EQ_PRESETS[nextIdx].label}`);
  }, [powerOn, eqIdx, flashOsd]);

  const handleToggleLoud = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    setLoud((prev) => {
      const next = !prev;
      flashOsd(`LOUDNESS : ${next ? 'MID-HIGH ON' : 'OFF'}`);
      return next;
    });
  }, [powerOn, flashOsd]);

  const handleToggleAtt = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    setAttenuated((prev) => {
      const next = !prev;
      flashOsd(next ? 'ATT : -20 dB MUTE' : `VOL : ${String(volume).padStart(2, '0')} / 62`);
      return next;
    });
  }, [powerOn, volume, flashOsd]);

  const handleToggleMusic = useCallback(() => {
    if (!powerOn) setPowerOn(true);
    const next = !musicEnabled;
    const active = pioneerAudio.setMusicEnabled(next);
    setMusicEnabled(active);
    pioneerAudio.playBeep('confirm');
    flashOsd(active ? 'SYNTH TUNER : LIVE FFT ON' : 'SYNTH TUNER : STANDBY');
  }, [powerOn, musicEnabled, flashOsd]);

  const handleToggleDisp = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    if (channelId === 'demo') {
      setChannelId('inicio');
      setCinemaOverride(false);
      flashOsd('DISP : STANDARD OEL + INFO');
      return;
    }
    setCinemaOverride((prev) => {
      const next = !prev;
      flashOsd(next ? 'DISP : FULL OEL CINEMA' : 'DISP : STANDARD SPLIT');
      return next;
    });
  }, [powerOn, channelId, flashOsd]);

  const handleToggleReverse = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('confirm');
    setReverse((prev) => {
      const next = !prev;
      flashOsd(`REV DEMO : ${next ? 'INVERTED OEL' : 'NORMAL OEL'}`);
      return next;
    });
  }, [powerOn, flashOsd]);

  const handleCycleDim = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    const nextDim = (dimIdx + 1) % DIM_STEPS.length;
    setDimIdx(nextDim);
    const stepLabels = ['DIMMER : 15/15 MAX', 'DIMMER : 11/15 MED', 'DIMMER : 07/15 NIGHT'];
    flashOsd(stepLabels[nextDim]);
  }, [powerOn, dimIdx, flashOsd]);

  const handleCycleIllum = useCallback(() => {
    if (!powerOn) return;
    pioneerAudio.playBeep('tap');
    const nextIdx = (illumIdx + 1) % ILLUM_THEMES.length;
    setIllumIdx(nextIdx);
    flashOsd(ILLUM_THEMES[nextIdx].osdTitle);
  }, [powerOn, illumIdx, flashOsd]);

  const handleToggleFlap = useCallback(() => {
    if (!powerOn) setPowerOn(true);
    pioneerAudio.playBeep('servo');
    setFlapOpen((prev) => {
      const next = !prev;
      flashOsd(next ? 'MOTORIZED FLAP : OPEN' : 'MOTORIZED FLAP : CLOSED');
      return next;
    });
  }, [powerOn, flashOsd]);

  const handleChangeVolume = useCallback(
    (nextVol: number) => {
      setAttenuated(false);
      setVolume(nextVol);
      pioneerAudio.playBeep('knob');
      flashOsd(`VOLUME : ${String(nextVol).padStart(2, '0')} / 62`);
    },
    [flashOsd],
  );

  const handleSelectService = useCallback(
    (idx: number) => {
      pioneerAudio.playBeep('tap');
      setActiveServiceIdx(idx);
      const srv = SERVICES_LIST[idx];
      if (srv) flashOsd(`CD TRK ${srv.code} : ${srv.category}`);
    },
    [flashOsd],
  );

  // Keyboard shortcuts for authentic tactile instrument control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key >= '1' && e.key <= '6') {
        const target = RADIO_CHANNELS[Number(e.key) - 1];
        if (target) selectChannel(target.id);
      } else if (e.key === 'ArrowRight') {
        handleSeek(1);
      } else if (e.key === 'ArrowLeft') {
        handleSeek(-1);
      } else if (e.key.toLowerCase() === 'e') {
        handleCycleOelMode();
      } else if (e.key.toLowerCase() === 'q') {
        handleCycleEq();
      } else if (e.key.toLowerCase() === 'r') {
        handleToggleReverse();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMusic();
      } else if (e.key.toLowerCase() === 'o') {
        handleToggleFlap();
      } else if (e.key === 'Escape' && flapOpen) {
        handleToggleFlap();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectChannel,
    handleSeek,
    handleCycleOelMode,
    handleCycleEq,
    handleToggleReverse,
    handleToggleMusic,
    handleToggleFlap,
    flapOpen,
  ]);

  const brightness = DIM_STEPS[dimIdx] ?? 1;

  return (
    <div
      className={`dashboard-stage illum-${illum.id} ${powerOn ? 'is-power-on' : 'is-power-off'}`}
    >
      {/* Subtle automotive dash ambient underglow synced with OEL screen */}
      <div className="dash-ambient-glow" aria-hidden="true" />

      <main className="headunit-chassis" aria-label="Consola Relicware DEH-R6400">
        {/* TOP METALLIC BEZEL & MOTORIZED CD SLOT HEADER */}
        <header className="chassis-top-bezel">
          <div className="bezel-brand-group">
            <span className="bezel-crest-mark" aria-hidden="true">
              Ω
            </span>
            <span className="bezel-brand-name">RELICWARE</span>
            <span className="bezel-model-code">DEH-R6400</span>
          </div>

          <div className="bezel-cd-slit-wrap" aria-hidden="true">
            <span className="bezel-slit-caption">COMPACT DISC DIGITAL AUDIO · ORGANIC EL</span>
            <div className="bezel-cd-slit">
              <div className="bezel-cd-slit-led" />
            </div>
          </div>

          <div className="bezel-spec-group">
            <span className="bezel-spec-badge">MOSFET 50W×4</span>
            <span className="bezel-spec-badge">SUPER TUNER III</span>
            <button
              type="button"
              className={`bezel-audio-pill ${musicEnabled ? 'is-live' : ''}`}
              onClick={handleToggleMusic}
              title="Activa o detiene el sintetizador Web Audio que impulsa el espectro en vivo (Tecla M)"
            >
              <span className="bezel-audio-dot" aria-hidden="true" />
              {musicEnabled ? 'SYNTH LIVE' : 'AUDIO OFF'}
            </button>
          </div>
        </header>

        {/* MOTORIZED FLAP-FACE CD BAY OVERLAY */}
        <MotorizedFlap open={flapOpen} reducedMotion={reducedMotion} onClose={handleToggleFlap} />

        {/* MAIN FACEPLATE: LEFT ROTARY WING + MASSIVE SMOKED-GLASS OEL CAVITY */}
        <div className="faceplate-core">
          {/* LEFT WING: SIGNATURE PIONEER DEH-P6400 ROTARY KNOB & SIDE KEYS */}
          <aside className="left-control-wing" aria-label="Controles primarios del panel">
            <div className="wing-top-keys">
              <button
                type="button"
                className="hw-key wing-key"
                onClick={handleSourceCycle}
                title="Cambiar fuente / sección"
              >
                <span className="hw-key-led" aria-hidden="true" />
                <span className="hw-key-label">SRC</span>
                <span className="hw-key-sub">SOURCE</span>
              </button>
              <button
                type="button"
                className={`hw-key wing-key ${flapOpen ? 'is-engaged' : ''}`}
                onClick={handleToggleFlap}
                title="Abrir carátula motorizada CD-R (Tecla O)"
              >
                <span className="hw-key-led" aria-hidden="true" />
                <span className="hw-key-label">OPEN</span>
                <span className="hw-key-sub">⏏ FLAP</span>
              </button>
            </div>

            <RotaryKnob
              volume={volume}
              attenuated={attenuated}
              powerOn={powerOn}
              onChangeVolume={handleChangeVolume}
              onTogglePop={(popped) => {
                pioneerAudio.playBeep('knob');
                flashOsd(popped ? 'ROTARY M.C. : POPPED OUT' : 'ROTARY M.C. : FLUSH LOCK');
              }}
            />

            <div className="wing-bottom-keys">
              <button
                type="button"
                className={`hw-key wing-key ${attenuated ? 'is-engaged' : ''}`}
                onClick={handleToggleAtt}
                title="Atenuar volumen -20dB"
              >
                <span className="hw-key-led" aria-hidden="true" />
                <span className="hw-key-label">ATT</span>
                <span className="hw-key-sub">MUTE</span>
              </button>
              <button
                type="button"
                className={`hw-key wing-key ${!powerOn ? 'is-engaged' : ''}`}
                onClick={handlePowerToggle}
                title="Encender / Standby"
              >
                <span className="hw-key-led" aria-hidden="true" />
                <span className="hw-key-label">PWR</span>
                <span className="hw-key-sub">{powerOn ? 'ON' : 'STBY'}</span>
              </button>
            </div>
          </aside>

          {/* CENTER-RIGHT: RECESSED SMOKED-ACRYLIC ORGANIC EL DISPLAY CAVITY */}
          <section
            className={`oel-glass-cavity ${reverse ? 'is-reverse' : ''} ${fullCinema ? 'is-full-cinema' : ''}`}
            style={{ filter: `brightness(${brightness})` }}
            aria-label="Pantalla Organic EL DEH-R6400"
          >
            {/* Physical curved smoked glass reflection & subtle phosphor scanline mask */}
            <div className="oel-glass-glare" aria-hidden="true" />
            <div className="oel-scanline-mask" aria-hidden="true" />

            {/* TOP HIGH-DPI SEGMENTED VFD INSTRUMENT HEADER */}
            <div className="oel-top-strip">
              <TopVfdHeaderCanvas
                channel={channel}
                activeServiceCode={activeService.code}
                eq={eq}
                loud={loud}
                attenuated={attenuated}
                volume={volume}
                reverse={reverse}
                musicEnabled={musicEnabled}
                lampTest={lampTest}
                reducedMotion={reducedMotion}
                powerOn={powerOn}
                osdMessage={osdMessage}
              />
            </div>

            {/* ACCESSIBLE LIVE OSD STATUS ANNOUNCER */}
            <div className="sr-only" role="status" aria-live="polite">
              {osdMessage ?? ''}
            </div>

            {/* INTERACTIVE SEGMENTED FM / CD TUNER DIAL SCALE */}
            <div className="oel-tuner-scale" role="tablist" aria-label="Escala de sintonización">
              <span className="tuner-scale-band" aria-hidden="true">
                TUNER
              </span>
              <div className="tuner-scale-track">
                {RADIO_CHANNELS.map((ch) => {
                  const isLocked = powerOn && channelId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={isLocked}
                      className={`tuner-scale-stop ${isLocked ? 'is-locked' : ''}`}
                      onClick={() => selectChannel(ch.id)}
                    >
                      <span className="tuner-tick-needle" aria-hidden="true" />
                      <span className="tuner-tick-freq">{ch.freq}</span>
                      <span className="tuner-tick-name">{ch.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <span className="tuner-sig-bars" aria-hidden="true" title="Señal FM/IP-BUS">
                <i className="is-on" />
                <i className="is-on" />
                <i className="is-on" />
                <i className="is-on" />
                <i className={powerOn ? 'is-on' : ''} />
              </span>
            </div>

            {/* MAIN DUAL-ZONE OEL STAGE */}
            <div className="oel-main-stage">
              {!powerOn ? (
                <div className="oel-standby-screen">
                  <p className="oel-standby-title">STANDBY // POWER OFF</p>
                  <p className="oel-standby-sub">
                    Presiona <strong>SRC</strong> o <strong>PWR</strong> para encender la consola RELICWARE DEH-R6400.
                  </p>
                  <button
                    type="button"
                    className="oel-cta primary"
                    onClick={handlePowerToggle}
                  >
                    ⏻ ENCENDER SISTEMA
                  </button>
                </div>
              ) : fullCinema ? (
                <div className="oel-cinema-full-layout">
                  <div className="oel-cinema-frame is-hero">
                    <OelCinemaCanvas
                      mode={oelMode.id}
                      reverse={reverse}
                      lampTest={lampTest}
                      bootProgress={bootProgress}
                      powerOn={powerOn}
                      fullCinema
                      reducedMotion={reducedMotion}
                      onCycleMode={handleCycleOelMode}
                    />
                  </div>
                  <OelChannelViews
                    channel="demo"
                    activeServiceIdx={activeServiceIdx}
                    oelMode={oelMode.id}
                    musicEnabled={musicEnabled}
                    reverse={reverse}
                    reducedMotion={reducedMotion}
                    onSelectChannel={selectChannel}
                    onSelectService={handleSelectService}
                    onSelectOelMode={handleSelectOelMode}
                    onToggleMusic={handleToggleMusic}
                    onToggleReverse={handleToggleReverse}
                  />
                </div>
              ) : (
                <div className="oel-split-layout">
                  {/* LEFT / PRIMARY RELICWARE LANDING CONTENT IN PURE OEL MATRIX */}
                  <div className="oel-content-pane">
                    <OelChannelViews
                      channel={channelId}
                      activeServiceIdx={activeServiceIdx}
                      oelMode={oelMode.id}
                      musicEnabled={musicEnabled}
                      reverse={reverse}
                      reducedMotion={reducedMotion}
                      onSelectChannel={selectChannel}
                      onSelectService={handleSelectService}
                      onSelectOelMode={handleSelectOelMode}
                      onToggleMusic={handleToggleMusic}
                      onToggleReverse={handleToggleReverse}
                    />
                  </div>

                  {/* RIGHT DEDICATED PIONEER DEH-P6400 OEL GRAPHICS CINEMA WINDOW */}
                  <div className="oel-cinema-pane">
                    <div className="oel-cinema-frame">
                      <OelCinemaCanvas
                        mode={oelMode.id}
                        reverse={reverse}
                        lampTest={lampTest}
                        bootProgress={bootProgress}
                        powerOn={powerOn}
                        fullCinema={false}
                        reducedMotion={reducedMotion}
                        onCycleMode={handleCycleOelMode}
                      />
                    </div>

                    {/* Quick 6-mode OEL phosphor selector bar */}
                    <div className="oel-mini-mode-bar" role="group" aria-label="Animaciones OEL">
                      {OEL_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`oel-mini-mode-chip ${oelMode.id === m.id ? 'is-active' : ''}`}
                          onClick={() => handleSelectOelMode(m.id)}
                          title={m.osdTitle}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* BOTTOM HIGH-DPI STEREO LEVEL METER & MICRO-SPECTRUM BAR */}
            <div className="oel-bottom-strip">
              <BottomMeterCanvas
                reverse={reverse}
                lampTest={lampTest}
                powerOn={powerOn}
                musicEnabled={musicEnabled}
                reducedMotion={reducedMotion}
              />
            </div>
          </section>
        </div>

        {/* BOTTOM TACTILE ILLUMINATED HARDWARE BUTTON DECK */}
        <nav className="bottom-control-deck" aria-label="Botones de presintonía y funciones Pioneer">
          {/* 6 PRESET CHANNEL BUTTONS */}
          <div className="preset-bank" role="group" aria-label="Canales de la landing">
            {RADIO_CHANNELS.map((ch) => {
              const isActive = powerOn && channelId === ch.id;
              const isContact = ch.id === 'contacto';
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`hw-preset-btn ${isActive ? 'is-active' : ''} ${isContact ? 'is-contact' : ''}`}
                  onClick={() => selectChannel(ch.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={`Preset ${ch.preset}: ${ch.shortLabel} (Tecla ${ch.preset})`}
                >
                  <span className="preset-num">{ch.preset}</span>
                  <span className="preset-label">{ch.shortLabel}</span>
                  <span className="preset-led-slit" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* SEEK / TRACK ROCKER */}
          <div className="seek-rocker" role="group" aria-label="Buscar pista o canal">
            <button
              type="button"
              className="hw-rocker-btn"
              onClick={() => handleSeek(-1)}
              aria-label="Anterior"
              title="Anterior (Flecha izquierda)"
            >
              ◀◀
            </button>
            <span className="seek-rocker-label" aria-hidden="true">
              SEEK / TRK
            </span>
            <button
              type="button"
              className="hw-rocker-btn"
              onClick={() => handleSeek(1)}
              aria-label="Siguiente"
              title="Siguiente (Flecha derecha)"
            >
              ▶▶
            </button>
          </div>

          {/* PIONEER DEH-P6400 DSP & DISPLAY FUNCTION KEYS */}
          <div className="function-bank" role="group" aria-label="Controles DSP y pantalla OEL">
            <button
              type="button"
              className="hw-func-btn"
              onClick={handleCycleOelMode}
              title="Cambiar animación OEL: Dolphins, Spectrum, VU, 3D Cubes, F1, Clock (Tecla E)"
            >
              <span>ENT</span>
              <small>{oelMode.label.slice(0, 4)}</small>
            </button>
            <button
              type="button"
              className="hw-func-btn"
              onClick={handleCycleEq}
              title="Cambiar curva Easy EQ (Tecla Q)"
            >
              <span>EQ</span>
              <small>{eq.short}</small>
            </button>
            <button
              type="button"
              className={`hw-func-btn ${loud ? 'is-engaged' : ''}`}
              onClick={handleToggleLoud}
              title="Refuerzo Loudness"
            >
              <span>LOUD</span>
              <small>{loud ? 'ON' : 'OFF'}</small>
            </button>
            <button
              type="button"
              className={`hw-func-btn ${fullCinema ? 'is-engaged' : ''}`}
              onClick={handleToggleDisp}
              title="Alternar vista OEL completa"
            >
              <span>DISP</span>
              <small>{fullCinema ? 'FULL' : 'DUAL'}</small>
            </button>
            <button
              type="button"
              className={`hw-func-btn ${reverse ? 'is-engaged' : ''}`}
              onClick={handleToggleReverse}
              title="Modo Pioneer Reverse Demo (Tecla R)"
            >
              <span>REV</span>
              <small>{reverse ? 'INV' : 'NRM'}</small>
            </button>
            <button
              type="button"
              className="hw-func-btn"
              onClick={handleCycleDim}
              title="Ajustar brillo de pantalla OEL"
            >
              <span>DIM</span>
              <small>{dimIdx === 0 ? '15' : dimIdx === 1 ? '11' : '07'}</small>
            </button>
            <button
              type="button"
              className="hw-func-btn"
              onClick={handleCycleIllum}
              title="Cambiar color de iluminación de botones"
            >
              <span>ILLUM</span>
              <small>{illum.label.slice(0, 3)}</small>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
};

import { useRef, useState } from 'react';

export interface RotaryKnobProps {
  volume: number;
  attenuated: boolean;
  powerOn: boolean;
  onChangeVolume: (next: number) => void;
  onTogglePop: (popped: boolean) => void;
}

export const RotaryKnob = ({
  volume,
  attenuated,
  powerOn,
  onChangeVolume,
  onTogglePop,
}: RotaryKnobProps) => {
  const [popped, setPopped] = useState(true);
  const dragRef = useRef<{ startY: number; startVol: number; moved: boolean } | null>(null);

  // Map 0..62 across -138deg to +138deg
  const angle = -138 + (volume / 62) * 276;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!powerOn) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startY: e.clientY,
      startVol: volume,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || !powerOn) return;
    const dy = state.startY - e.clientY;
    if (Math.abs(dy) > 3) state.moved = true;
    const deltaVol = Math.round(dy / 3.2);
    const next = Math.max(0, Math.min(62, state.startVol + deltaVol));
    if (next !== volume) {
      onChangeVolume(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!powerOn) return;
    if (state && !state.moved) {
      const nextPop = !popped;
      setPopped(nextPop);
      onTogglePop(nextPop);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!powerOn) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 2 : -2;
    const next = Math.max(0, Math.min(62, volume + step));
    if (next !== volume) {
      onChangeVolume(next);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!powerOn) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChangeVolume(Math.min(62, volume + 2));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChangeVolume(Math.max(0, volume - 2));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const nextPop = !popped;
      setPopped(nextPop);
      onTogglePop(nextPop);
    }
  };

  return (
    <div className="rotary-assembly">
      <div className="rotary-bezel-ring">
        <div
          className={`rotary-glow-halo ${powerOn ? 'is-lit' : ''} ${attenuated ? 'is-att' : ''}`}
          aria-hidden="true"
        />
        <div
          role="slider"
          tabIndex={0}
          aria-label="Perilla rotatoria de volumen Pioneer"
          aria-valuemin={0}
          aria-valuemax={62}
          aria-valuenow={volume}
          aria-valuetext={attenuated ? 'Atenuado' : `Volumen ${volume} de 62`}
          className={`rotary-knob ${popped ? 'is-popped' : 'is-recessed'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onKeyDown={handleKeyDown}
          title="Arrastra arriba/abajo o usa la rueda para Volumen (00–62) · Clic para retraer"
        >
          <div className="rotary-knurl" />
          <div className="rotary-cap" style={{ transform: `rotate(${angle}deg)` }}>
            <span className="rotary-indicator-dot" />
          </div>
          <div className="rotary-center-label" aria-hidden="true">
            <span>VOL</span>
            <strong>{attenuated ? 'ATT' : String(volume).padStart(2, '0')}</strong>
          </div>
        </div>
      </div>
      <div className="rotary-caption" aria-hidden="true">
        <span>ROTARY M.C.</span>
        <span className="rotary-hint">{popped ? 'DRAG / WHEEL' : 'POPPED IN'}</span>
      </div>
    </div>
  );
};

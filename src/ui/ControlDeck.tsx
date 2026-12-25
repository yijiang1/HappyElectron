import React, { useEffect, useRef } from 'react';
import { BeamControls, BeamControlsProps } from './BeamControls';

interface ControlDeckProps extends Omit<BeamControlsProps, 'busy'> {
  flying: boolean;
  onFire: () => void;
  /** The one line of text that talks to the player. */
  message: string;
  tone: 'brief' | 'good' | 'bad';
}

/** The dock under the arena, plus the keyboard shortcuts that mirror it. */
export const ControlDeck: React.FC<ControlDeckProps> = (props) => {
  const { flying, onFire, message, tone, ...controls } = props;
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { beam, energy, impact, onEnergy, onImpact } = latest.current;
      const target = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (target.matches('select, textarea, input:not([type="range"])')) return;
      if (e.code === 'Space') {
        if (target.closest('button, a')) return; // Space already presses the focused button
        e.preventDefault();
        if (!e.repeat) latest.current.onFire();
        return;
      }
      if (target.matches('input')) return; // A focused slider handles its own arrows
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }[e.code];
      if (!move) return;
      e.preventDefault();
      if (latest.current.flying) return;
      if (move[0]) onImpact(impact + move[0] * (e.shiftKey ? 10 : 1));
      else onEnergy(energy + move[1] * beam.energyStep * (e.shiftKey ? 5 : 1));
    };
    // After a click or drag, hand the keyboard back to the game so Space always drops.
    const onPointerUp = () => {
      const active = document.activeElement as HTMLElement | null;
      if (active?.matches('button, input[type="range"]') && !active.closest('dialog')) active.blur();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  return (
    <section className="dock" aria-label="Launch controls">
      <p className="coach" role="status" data-tone={tone}>{message}</p>
      <BeamControls {...controls} busy={flying} />
      <button className="btn drop" onClick={onFire} aria-keyshortcuts="Space">
        <span>{flying ? 'Skip' : 'Drop!'}</span>
        <kbd aria-hidden="true">space</kbd>
      </button>
    </section>
  );
};

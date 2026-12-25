import React, { useState } from 'react';
import { ListOrdered, Microscope, Play, Settings, Shapes, Volume2, VolumeX } from 'lucide-react';
import { useGame } from '../game/store';
import { GameSettings, GameState } from '../game/types';
import { HonestyModal } from './HonestyModal';
import { Modal } from './Modal';
import { ShotLogModal } from './ShotLogModal';

const PAGES: { id: GameState['activePage']; name: string; Icon: typeof Play }[] = [
  { id: 'play', name: 'Adventure', Icon: Play },
  { id: 'sandbox', name: 'Playground', Icon: Shapes },
  // Hidden for now. To bring the Lab back, add: { id: 'tune', name: 'Lab', Icon: FlaskConical }
];

export const Header: React.FC = () => {
  const { state: { settings, activePage }, dispatch } = useGame();
  const [open, setOpen] = useState<'menu' | 'log' | 'science' | null>(null);
  const update = (change: Partial<GameSettings>) => dispatch({ type: 'UPDATE_SETTINGS', settings: change });
  const close = () => setOpen(null);

  return (
    <header className="topbar">
      <div className="brand">
        <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
          <path d="M5 17a15 14 0 0 1 30 0q-3.8-3-7.500 0q-3.800-3-7.500 0q-3.800-3-7.500 0q-3.800-3-7.500 0Z" fill="#ff5563" stroke="#2b2140" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12.500 16.500C13 8 16 4 20 3.200C24 4 27 8 27.500 16.500q-3.800-2.800-7.500 .5q-3.700-3.300-7.500-.5Z" fill="#fff6e6" stroke="#2b2140" strokeWidth="1.600" />
          <path d="M6 17.500 14 28M34 17.500 26 28" stroke="#2b2140" strokeWidth="1.600" />
          <circle cx="20" cy="30" r="8" fill="#ffd23c" stroke="#2b2140" strokeWidth="2" />
          <circle cx="17.200" cy="29" r="1.400" fill="#2b2140" /><circle cx="22.800" cy="29" r="1.400" fill="#2b2140" />
          <path d="M17 32.500q3 2.800 6 0" stroke="#2b2140" strokeWidth="1.600" fill="none" strokeLinecap="round" />
        </svg>
        <span>Happy Electron</span>
      </div>

      <nav className="tabs" aria-label="Modes">
        {PAGES.map(({ id, name, Icon }) => (
          <button key={id} aria-current={activePage === id ? 'page' : undefined} onClick={() => dispatch({ type: 'SET_PAGE', page: id })}>
            <Icon size={18} aria-hidden="true" /> <span>{name}</span>
          </button>
        ))}
      </nav>

      <div className="tools">
        <button className="btn icon" onClick={() => update({ audioMuted: !settings.audioMuted })} aria-label={settings.audioMuted ? 'Turn sound on' : 'Turn sound off'}>
          {settings.audioMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        <button className="btn icon" onClick={() => setOpen('menu')} aria-label="Menu"><Settings size={20} /></button>
      </div>

      {open === 'menu' && (
        <Modal title="Menu" className="menu" onClose={close}>
          <fieldset className="segmented">
            <legend>Flight speed</legend>
            {[0.6, 1, 1.5, 2].map((speed) => (
              <label key={speed}>
                <input type="radio" name="speed" checked={settings.speedMultiplier === speed} onChange={() => update({ speedMultiplier: speed })} />
                <span>{speed}×</span>
              </label>
            ))}
          </fieldset>
          <label className="switch">
            <input type="checkbox" checked={settings.showAimGuide} onChange={(e) => update({ showAimGuide: e.target.checked })} />
            <span><b>Aim guide</b>Dots show where you’d land if nothing pulled or pushed you.</span>
          </label>
          <label className="switch">
            <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => update({ reducedMotion: e.target.checked })} />
            <span><b>Reduce motion</b>Skip the flight and show the finished path straight away.</span>
          </label>
          <div className="menu-links">
            <button className="btn" onClick={() => setOpen('log')}><ListOrdered size={18} /> Flight log</button>
            <button className="btn" onClick={() => setOpen('science')}><Microscope size={18} /> The science</button>
          </div>
          <p className="keys"><kbd>space</kbd> drop or skip <kbd>←</kbd><kbd>→</kbd> drop spot <kbd>↑</kbd><kbd>↓</kbd> power <kbd>shift</kbd> bigger steps</p>
        </Modal>
      )}
      {open === 'log' && <ShotLogModal onClose={close} />}
      {open === 'science' && <HonestyModal onClose={close} />}
    </header>
  );
};

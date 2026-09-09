import React, { useState } from 'react';
import { useGame } from '../game/store';
import { Volume2, VolumeX, FastForward, Info, Table, Compass, Play, Sliders } from 'lucide-react';
import { ShotLogModal } from './ShotLogModal';
import { HonestyModal } from './HonestyModal';

export const Header: React.FC = () => {
  const { state, dispatch } = useGame();
  const [showLogs, setShowLogs] = useState(false);
  const [showHonesty, setShowHonesty] = useState(false);

  const toggleAudio = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: { audioMuted: !state.settings.audioMuted },
    });
  };

  const cycleSpeed = () => {
    const speeds = [0.6, 1.0, 1.5, 2.0];
    const currentIndex = speeds.indexOf(state.settings.speedMultiplier);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: { speedMultiplier: nextSpeed },
    });
  };

  const toggleReducedMotion = () => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: { reducedMotion: !state.settings.reducedMotion },
    });
  };

  return (
    <>
      <header
        style={{
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          borderBottom: '1px solid #90CAF9',
          background: '#D8D1C2',
        }}
      >
        {/* Title and Tagline */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: '#1A3A5C',
              fontFamily: "'Courier New', Courier, monospace",
            }}
          >
            🪂 HAPPY ELECTRON
          </div>
          <div
            style={{
              fontSize: 12.5,
              color: '#2E7D32',
              fontWeight: 600,
            }}
          >
            Parachute Coulomb Physics · Guide the Electron to the Safe Landing Bar!
          </div>
        </div>

        {/* Navigation & Utilities */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* Mode Switcher */}
          <div
            style={{
              display: 'flex',
              background: '#C8DDF0',
              borderRadius: 6,
              padding: 2,
              border: '1px solid #90CAF9',
            }}
          >
            <button
              onClick={() => dispatch({ type: 'SET_PAGE', page: 'play' })}
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                border: 'none',
                background: state.activePage === 'play' ? '#1565C0' : 'transparent',
                color: state.activePage === 'play' ? '#FFFFFF' : '#1A3A5C',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Play size={13} /> Adventure
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_PAGE', page: 'sandbox' })}
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                border: 'none',
                background: state.activePage === 'sandbox' ? '#1565C0' : 'transparent',
                color: state.activePage === 'sandbox' ? '#FFFFFF' : '#1A3A5C',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Compass size={13} /> Playground
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_PAGE', page: 'tune' })}
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                border: 'none',
                background: state.activePage === 'tune' ? '#1565C0' : 'transparent',
                color: state.activePage === 'tune' ? '#FFFFFF' : '#1A3A5C',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Sliders size={13} /> Lab
            </button>
          </div>

          {/* Speed Toggle */}
          <button
            onClick={cycleSpeed}
            title="Playback Speed"
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: '#C8DDF0',
              color: '#1A3A5C',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <FastForward size={13} /> {state.settings.speedMultiplier}×
          </button>

          {/* Reduced Motion */}
          <button
            onClick={toggleReducedMotion}
            title="Toggle Instant / Animated Flight"
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: state.settings.reducedMotion ? '#1565C0' : '#C8DDF0',
              color: state.settings.reducedMotion ? '#FFFFFF' : '#1A3A5C',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {state.settings.reducedMotion ? 'Instant Flight' : 'Animated'}
          </button>

          {/* Audio Toggle */}
          <button
            onClick={toggleAudio}
            title={state.settings.audioMuted ? 'Unmute Audio' : 'Mute Audio'}
            style={{
              padding: '5px 8px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: state.settings.audioMuted ? '#B8D4EC' : '#C8DDF0',
              color: '#1A3A5C',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {state.settings.audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          {/* Flight Log */}
          <button
            onClick={() => setShowLogs(true)}
            title="View Flight History & Export CSV"
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: '#C8DDF0',
              color: '#1A3A5C',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Table size={14} /> Flight Log
          </button>

          {/* Science Guide */}
          <button
            onClick={() => setShowHonesty(true)}
            title="Physics Simulation Principles"
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: '#C8DDF0',
              color: '#1A3A5C',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Info size={15} />
          </button>
        </div>
      </header>

      {showLogs && <ShotLogModal onClose={() => setShowLogs(false)} />}
      {showHonesty && <HonestyModal onClose={() => setShowHonesty(false)} />}
    </>
  );
};

import React from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { sound } from '../audio/sound';

export const BeamControls: React.FC = () => {
  const { state, dispatch } = useGame();
  const { energy, impact, isFiring } = state;
  const currentLvl = LEVELS.find((l) => l.id === state.currentLevelId) || LEVELS[0];

  const minEnergy = currentLvl.beam?.minEnergy ?? 20;
  const maxEnergy = currentLvl.beam?.maxEnergy ?? 300;
  const energyStep = currentLvl.beam?.energyStep ?? 5;

  const minImpact = currentLvl.beam?.minImpact ?? -150;
  const maxImpact = currentLvl.beam?.maxImpact ?? 150;
  const impactStep = currentLvl.beam?.impactStep ?? 1;

  const handleEnergyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_ENERGY', energy: Number(e.target.value) });
  };

  const handleImpactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_IMPACT', impact: Number(e.target.value) });
  };

  const nudgeImpact = (delta: number) => {
    if (isFiring) return;
    sound.playClick();
    const nextImpact = Math.max(minImpact, Math.min(maxImpact, impact + delta));
    dispatch({ type: 'SET_IMPACT', impact: nextImpact });
  };

  return (
    <div
      style={{
        background: '#E4DFD3',
        borderRadius: 8,
        padding: '12px 16px',
        borderTop: '1px solid #F0ECE1',
        borderBottom: '1px solid #B7B1A2',
        borderLeft: '1px solid #CBC5B6',
        borderRight: '1px solid #CBC5B6',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Launch Power Slider */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1A3A5C' }}>
            ⚡ DROP POWER
          </span>
          <span
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 14,
              fontWeight: 700,
              color: '#15191D',
              background: '#C8DDF0',
              padding: '2px 8px',
              borderRadius: 4,
            }}
          >
            {energy} keV
          </span>
        </div>
        <input
          type="range"
          min={minEnergy}
          max={maxEnergy}
          step={energyStep}
          value={energy}
          disabled={isFiring}
          onChange={handleEnergyChange}
          style={{ width: '100%', accentColor: '#1565C0', cursor: isFiring ? 'not-allowed' : 'pointer' }}
        />
        <div style={{ fontSize: 11.5, color: '#3A6A9A', marginTop: 2 }}>
          Allowed range: {minEnergy}–{maxEnergy} keV. Faster electrons curve less!
        </div>
      </div>

      {/* Aim Offset Slider */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1A3A5C' }}>
            🎯 DROP POSITION (PARACHUTE RELEASE)
          </span>
          <span
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 14,
              fontWeight: 700,
              color: '#15191D',
              background: '#C8DDF0',
              padding: '2px 8px',
              borderRadius: 4,
            }}
          >
            {impact > 0 ? '+' : ''}{impact} pm
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            disabled={isFiring || impact <= minImpact}
            onClick={() => nudgeImpact(-1)}
            title="Nudge 1 pm left"
            style={{
              border: '1px solid #90CAF9',
              background: '#FFFFFF',
              borderRadius: 4,
              cursor: isFiring || impact <= minImpact ? 'not-allowed' : 'pointer',
              padding: '3px 9px',
              fontWeight: 800,
              fontSize: 14,
              color: '#1A3A5C',
            }}
          >
            –
          </button>
          <input
            type="range"
            min={minImpact}
            max={maxImpact}
            step={impactStep}
            value={impact}
            disabled={isFiring}
            onChange={handleImpactChange}
            style={{ flex: 1, accentColor: '#1565C0', cursor: isFiring ? 'not-allowed' : 'pointer' }}
          />
          <button
            disabled={isFiring || impact >= maxImpact}
            onClick={() => nudgeImpact(1)}
            title="Nudge 1 pm right"
            style={{
              border: '1px solid #90CAF9',
              background: '#FFFFFF',
              borderRadius: 4,
              cursor: isFiring || impact >= maxImpact ? 'not-allowed' : 'pointer',
              padding: '3px 9px',
              fontWeight: 800,
              fontSize: 14,
              color: '#1A3A5C',
            }}
          >
            +
          </button>
        </div>
        <div style={{ fontSize: 11.5, color: '#3A6A9A', marginTop: 2 }}>
          Parachute Drop Slot: {minImpact} to {maxImpact} pm. Drag drop rig or use slider!
        </div>
      </div>
    </div>
  );
};

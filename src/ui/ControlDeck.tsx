import React from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { sound } from '../audio/sound';
import { Play as PlayIcon, Lightbulb, CheckCircle2, ChevronRight, Zap } from 'lucide-react';
import { LevelSolution } from '../engine/solution';

interface ControlDeckProps {
  onFire: () => void;
  currentLiveLoss?: number;
  solution: LevelSolution | null;
  showSolutionGuide: boolean;
  onToggleSolutionGuide: () => void;
  onApplySolution: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  onFire,
  currentLiveLoss = 0,
  solution,
  showSolutionGuide,
  onToggleSolutionGuide,
  onApplySolution,
}) => {
  const { state, dispatch } = useGame();
  const { energy, impact, isFiring, activeResult, currentLevelId } = state;
  const currentLvl = LEVELS.find((l) => l.id === currentLevelId) || LEVELS[0];
  const currentIndex = LEVELS.findIndex((l) => l.id === currentLevelId);
  const nextLevel = LEVELS[currentIndex + 1];

  const minEnergy = currentLvl.beam?.minEnergy ?? 20;
  const maxEnergy = currentLvl.beam?.maxEnergy ?? 300;
  const energyStep = currentLvl.beam?.energyStep ?? 5;

  const minImpact = currentLvl.beam?.minImpact ?? -150;
  const maxImpact = currentLvl.beam?.maxImpact ?? 150;
  const impactStep = currentLvl.beam?.impactStep ?? 1;

  const isHit = activeResult?.marker?.hit;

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

  const nudgeEnergy = (delta: number) => {
    if (isFiring) return;
    sound.playClick();
    const nextEnergy = Math.max(minEnergy, Math.min(maxEnergy, energy + delta));
    dispatch({ type: 'SET_ENERGY', energy: nextEnergy });
  };

  const handleNextLevel = () => {
    if (nextLevel) {
      dispatch({ type: 'SET_LEVEL', levelId: nextLevel.id });
    }
  };

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: 10,
        padding: '12px 14px',
        border: '1px solid #B0C4DE',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        width: '100%',
      }}
    >
      {/* 1. Primary Big Tactile Launch Button (Eye-level, zero scrolling!) */}
      <button
        onClick={onFire}
        disabled={isFiring}
        style={{
          width: '100%',
          padding: '14px 12px',
          borderRadius: 8,
          border: '2px solid #00C853',
          background: isFiring
            ? '#81C784'
            : 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
          color: '#FFFFFF',
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: '0.04em',
          cursor: isFiring ? 'wait' : 'pointer',
          boxShadow: isFiring
            ? 'none'
            : '0 4px 0 #047857, 0 5px 10px rgba(16, 185, 129, 0.3)',
          transform: isFiring ? 'translateY(2px)' : 'none',
          transition: 'all 0.1s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {isFiring ? <Zap size={18} className="animate-spin" /> : <PlayIcon size={18} fill="#FFF" />}
        <span>{isFiring ? '🪂 PARACHUTING IN FLIGHT... WHEEE!' : '🪂 DROP ELECTRON!'}</span>
        <span style={{ fontSize: 10, background: 'rgba(0,0,0,0.2)', padding: '2px 6px', borderRadius: 4, marginLeft: 4 }}>
          SPACE
        </span>
      </button>

      {/* 2. Mission Target Banner */}
      <div
        style={{
          background: '#E8F5E9',
          border: '1.5px solid #A5D6A7',
          borderRadius: 7,
          padding: '6px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 16 }}>{currentLvl.goal.targetArea.icon}</span>
          <span style={{ color: '#1B5E20', fontWeight: 800 }}>
            Safe Landing Bar ({currentLvl.goal.targetArea.name}):
          </span>
          <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#2E7D32' }}>
            x: {currentLvl.goal.targetArea.xMin}–{currentLvl.goal.targetArea.xMax}
          </span>
        </div>
        {currentLvl.goal.loss && (
          <span style={{ color: '#1565C0', fontWeight: 700, fontSize: 11, background: '#E3F2FD', padding: '1px 5px', borderRadius: 4 }}>
            💧 {currentLvl.goal.loss.min}–{currentLvl.goal.loss.max} eV
          </span>
        )}
      </div>

      {/* 3. Launch Knobs: Power & Aim Offset */}
      <div
        style={{
          background: '#F8FAFC',
          border: '1px solid #E2E8F0',
          borderRadius: 8,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Launch Power */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#1E293B' }}>
              ⚡ DROP ENERGY / POWER
            </span>
            <span
              style={{
                fontFamily: 'ui-monospace, monospace',
                fontSize: 13,
                fontWeight: 800,
                color: '#0284C7',
                background: '#E0F2FE',
                padding: '1px 7px',
                borderRadius: 4,
              }}
            >
              {energy} keV
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              disabled={isFiring || energy <= minEnergy}
              onClick={() => nudgeEnergy(-energyStep)}
              style={{
                border: '1px solid #CBD5E1',
                background: '#F1F5F9',
                borderRadius: 4,
                cursor: isFiring || energy <= minEnergy ? 'not-allowed' : 'pointer',
                padding: '2px 7px',
                fontWeight: 800,
                fontSize: 12,
                color: '#334155',
              }}
            >
              –
            </button>
            <input
              type="range"
              min={minEnergy}
              max={maxEnergy}
              step={energyStep}
              value={energy}
              disabled={isFiring}
              onChange={handleEnergyChange}
              style={{ flex: 1, accentColor: '#0284C7', cursor: isFiring ? 'not-allowed' : 'pointer' }}
            />
            <button
              disabled={isFiring || energy >= maxEnergy}
              onClick={() => nudgeEnergy(energyStep)}
              style={{
                border: '1px solid #CBD5E1',
                background: '#F1F5F9',
                borderRadius: 4,
                cursor: isFiring || energy >= maxEnergy ? 'not-allowed' : 'pointer',
                padding: '2px 7px',
                fontWeight: 800,
                fontSize: 12,
                color: '#334155',
              }}
            >
              +
            </button>
          </div>
        </div>

        {/* Aim Offset (Drop Position) */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#1E293B' }}>
              🎯 DROP POSITION (PARACHUTE RELEASE)
            </span>
            <span
              style={{
                fontFamily: 'ui-monospace, monospace',
                fontSize: 13,
                fontWeight: 800,
                color: '#059669',
                background: '#D1FAE5',
                padding: '1px 7px',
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
              style={{
                border: '1px solid #CBD5E1',
                background: '#F1F5F9',
                borderRadius: 4,
                cursor: isFiring || impact <= minImpact ? 'not-allowed' : 'pointer',
                padding: '2px 7px',
                fontWeight: 800,
                fontSize: 12,
                color: '#334155',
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
              style={{ flex: 1, accentColor: '#059669', cursor: isFiring ? 'not-allowed' : 'pointer' }}
            />
            <button
              disabled={isFiring || impact >= maxImpact}
              onClick={() => nudgeImpact(1)}
              style={{
                border: '1px solid #CBD5E1',
                background: '#F1F5F9',
                borderRadius: 4,
                cursor: isFiring || impact >= maxImpact ? 'not-allowed' : 'pointer',
                padding: '2px 7px',
                fontWeight: 800,
                fontSize: 12,
                color: '#334155',
              }}
            >
              +
            </button>
          </div>
          <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
            Allowed drop slot: {minImpact} to {maxImpact} pm (Drag drop rig or use slider)
          </div>
        </div>
      </div>

      {/* 4. Solution Guide Hint Station */}
      {solution && (
        <div
          style={{
            background: '#F0FDFA',
            border: '1px solid #99F6E4',
            borderRadius: 7,
            padding: '7px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#0F766E' }}>
            <Lightbulb size={14} color="#0D9488" />
            <span>
              <strong>Hint:</strong> {solution.energyKeV} keV @ {solution.impactPm > 0 ? `+${solution.impactPm}` : solution.impactPm} pm
            </span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              onClick={onToggleSolutionGuide}
              style={{
                background: showSolutionGuide ? '#0F766E' : '#FFFFFF',
                color: showSolutionGuide ? '#FFFFFF' : '#0F766E',
                border: '1px solid #0F766E',
                borderRadius: 4,
                padding: '2px 6px',
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {showSolutionGuide ? 'Hide Line' : 'Guide Line'}
            </button>
            <button
              onClick={onApplySolution}
              style={{
                background: '#14B8A6',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 4,
                padding: '2px 8px',
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <CheckCircle2 size={11} /> Auto-Set
            </button>
          </div>
        </div>
      )}

      {/* 5. Compact Flight Terminal & Result Readout */}
      <div
        style={{
          fontFamily: 'ui-monospace, monospace',
          fontSize: 11.5,
          background: '#0F172A',
          color: '#38BDF8',
          borderRadius: 7,
          padding: '8px 10px',
          minHeight: 65,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.3)',
        }}
      >
        {isFiring ? (
          <div>
            <div style={{ color: '#4ADE80', fontWeight: 800 }}>► 🪂 PARACHUTING IN FLIGHT! WHEEE! ⚡</div>
            <div style={{ color: '#94A3B8', marginTop: 2 }}>
              Air Drag Loss: {Math.round(currentLiveLoss * 10) / 10} eV
            </div>
          </div>
        ) : activeResult ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Touchdown: <strong style={{ color: '#FFF' }}>x = {activeResult.marker ? Math.round(activeResult.marker.x) : 'N/A'}</strong></span>
              <span style={{ fontWeight: 800, color: isHit ? '#4ADE80' : '#F87171' }}>
                {isHit ? '✓ SAFE LANDING!' : '✗ MISSED BAR'}
              </span>
            </div>
            {isHit ? (
              <div style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#4ADE80', fontWeight: 800 }}>🎉 SAFE TOUCHDOWN CLEARED!</span>
                {nextLevel && (
                  <button
                    onClick={handleNextLevel}
                    style={{
                      background: '#22C55E',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: 4,
                      padding: '2px 8px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    Next Level <ChevronRight size={13} />
                  </button>
                )}
              </div>
            ) : (
              <div style={{ color: '#FCD34D', fontSize: 10.5, marginTop: 2 }}>
                {activeResult.marker && activeResult.marker.x < currentLvl.goal.targetArea.xMin
                  ? '◀ Parachute drifted left of Safe Landing Bar. Aim closer to proton or lower drop energy!'
                  : activeResult.marker && activeResult.marker.x > currentLvl.goal.targetArea.xMax
                  ? '▶ Parachute drifted right of Safe Landing Bar. Aim wider or increase drop energy!'
                  : 'Check air drag resistance or drop trajectory path!'}
              </div>
            )}
          </div>
        ) : (
          <div style={{ color: '#94A3B8' }}>
            <span style={{ color: '#38BDF8', fontWeight: 700 }}>🪂 Parachute ready!</span> Press Spacebar or click Drop Electron.
          </div>
        )}
      </div>
    </div>
  );
};

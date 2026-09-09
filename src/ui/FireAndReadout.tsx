import React from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { Play } from 'lucide-react';

interface FireAndReadoutProps {
  onFire: () => void;
  currentLiveLoss?: number;
}

export const FireAndReadout: React.FC<FireAndReadoutProps> = ({ onFire, currentLiveLoss = 0 }) => {
  const { state, dispatch } = useGame();
  const { currentLevelId, isFiring, activeResult } = state;
  const currentLvl = LEVELS.find((l) => l.id === currentLevelId) || LEVELS[0];
  const currentLvlIndex = LEVELS.findIndex((l) => l.id === currentLevelId);
  const nextLevel = LEVELS[currentLvlIndex + 1];

  const handleNextLevel = () => {
    if (nextLevel) {
      dispatch({ type: 'SET_LEVEL', levelId: nextLevel.id });
    }
  };

  const isHit = activeResult?.marker?.hit;

  return (
    <div
      style={{
        background: '#E8F4FD',
        borderRadius: 8,
        padding: '12px 14px',
        border: '1px solid #90CAF9',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Big Tactile Fire Button */}
      <button
        onClick={onFire}
        disabled={isFiring}
        style={{
          padding: '13px 0',
          borderRadius: 8,
          border: '2px solid #E65100',
          background: isFiring ? '#FFB74D' : '#FF9800',
          color: '#FFF',
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: '0.06em',
          cursor: isFiring ? 'wait' : 'pointer',
          boxShadow: isFiring ? 'none' : '0 3px 0 #E65100, 0 4px 6px rgba(0,0,0,0.15)',
          transform: isFiring ? 'translateY(2px)' : 'none',
          transition: 'all 0.1s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Play size={18} fill="#FFF" />
        {isFiring ? '🪂 WHEEE! ⚡' : '🪂 DROP ELECTRON!'}
      </button>

      {/* Phosphor Terminal Readout */}
      <div
        style={{
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 12.5,
          background: '#0D223A',
          color: '#80D8FF',
          borderRadius: 6,
          padding: '10px 12px',
          minHeight: 110,
          lineHeight: 1.5,
          border: '1px solid #1E4976',
          boxShadow: 'inset 0 0 10px rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {isFiring ? (
          <div>
            <div style={{ color: '#00E676', fontWeight: 800, letterSpacing: '0.04em' }}>
              ► 🪂 PARACHUTING IN FLIGHT! WHEEE! ⚡
            </div>
            <div style={{ marginTop: 4, color: '#B3E5FC' }}>
              Parachuting through the proton Coulomb field…
            </div>
            <div style={{ marginTop: 4 }}>
              Air Drag Loss: <strong style={{ color: '#FFF' }}>{Math.round(currentLiveLoss * 10) / 10} eV</strong> / 60 eV
            </div>
          </div>
        ) : activeResult ? (
          activeResult.outcome === 'absorbed' ? (
            <div>
              <div style={{ color: '#FF5252', fontWeight: 800 }}>
                💥 STUCK IN DRAG CLOUD!
              </div>
              <div style={{ fontSize: 11.5, color: '#FFCDD2', marginTop: 2 }}>
                Air resistance completely stopped your electron (hit 60 eV threshold).
              </div>
              <div style={{ fontSize: 11, color: '#FFE082', marginTop: 4 }}>
                💡 Tip: Increase drop energy or release wider off-center to avoid the drag cloud.
              </div>
            </div>
          ) : (
            <div>
              {/* Landing Position Diagnosis */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  Touchdown X:&nbsp;&nbsp;
                  <strong style={{ color: '#FFFFFF' }}>
                    x = {activeResult.marker ? Math.round(activeResult.marker.x) : 'N/A'}
                  </strong>
                  &nbsp;({activeResult.band})
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color:
                      activeResult.marker &&
                      activeResult.marker.x >= currentLvl.goal.targetArea.xMin - 1e-4 &&
                      activeResult.marker.x <= currentLvl.goal.targetArea.xMax + 1e-4
                        ? '#69F0AE'
                        : '#FF8A80',
                  }}
                >
                  {activeResult.marker &&
                  activeResult.marker.x >= currentLvl.goal.targetArea.xMin - 1e-4 &&
                  activeResult.marker.x <= currentLvl.goal.targetArea.xMax + 1e-4
                    ? '✓ SAFE TOUCHDOWN'
                    : activeResult.marker && activeResult.marker.x < currentLvl.goal.targetArea.xMin
                    ? `◀ DRIFTED LEFT (Need x ≥ ${currentLvl.goal.targetArea.xMin})`
                    : `▶ DRIFTED RIGHT (Need x ≤ ${currentLvl.goal.targetArea.xMax})`}
                </span>
              </div>

              {/* Loss Diagnosis */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                <span>
                  Air Drag:&nbsp;&nbsp;
                  <strong style={{ color: '#FFFFFF' }}>
                    {Math.round(activeResult.lossEV * 10) / 10} eV
                  </strong>
                </span>
                {currentLvl.goal.loss ? (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color:
                        activeResult.lossEV >= currentLvl.goal.loss.min - 1e-4 &&
                        activeResult.lossEV <= currentLvl.goal.loss.max + 1e-4
                          ? '#69F0AE'
                          : '#FF8A80',
                    }}
                  >
                    {activeResult.lossEV >= currentLvl.goal.loss.min - 1e-4 &&
                    activeResult.lossEV <= currentLvl.goal.loss.max + 1e-4
                      ? '✓ IN TARGET RANGE'
                      : activeResult.lossEV < currentLvl.goal.loss.min
                      ? `▼ LOW (Need ${currentLvl.goal.loss.min}+ eV)`
                      : `▲ HIGH (Need <${currentLvl.goal.loss.max} eV)`}
                  </span>
                ) : (
                  <span style={{ fontSize: 11, color: '#90CAF9' }}>Clear air glide</span>
                )}
              </div>

              {/* Overall Hit / Miss & Guidance */}
              <div style={{ marginTop: 6, paddingTop: 4, borderTop: '1px solid #1E4976', fontSize: 11.5 }}>
                {isHit ? (
                  <span style={{ color: '#69F0AE', fontWeight: 800 }}>
                    🪂 SAFE TOUCHDOWN ON LANDING BAR! {currentLvl.goal.targetArea.icon}
                  </span>
                ) : (
                  <div style={{ color: '#FFD54F' }}>
                    <span>⚠️ Missed Safe Landing Bar: </span>
                    {activeResult.marker && activeResult.marker.x < currentLvl.goal.targetArea.xMin ? (
                      <span>Curve more right (release closer to proton or lower drop energy).</span>
                    ) : activeResult.marker && activeResult.marker.x > currentLvl.goal.targetArea.xMax ? (
                      <span>Curve less right (release wider or increase drop energy).</span>
                    ) : currentLvl.goal.loss && activeResult.lossEV > currentLvl.goal.loss.max ? (
                      <span>Air resistance too high — increase drop energy!</span>
                    ) : (
                      <span>Air drag too low — drift deeper into the drag zone.</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        ) : (
          <div style={{ opacity: 0.9, fontSize: 12 }}>
            <div style={{ color: '#00E676', fontWeight: 700, marginBottom: 2 }}>
              🪂 READY FOR PARACHUTE DROP
            </div>
            <div>🪂 Safe Landing Bar: {currentLvl.goal.targetArea.icon} {currentLvl.goal.targetArea.name} (x: {currentLvl.goal.targetArea.xMin}–{currentLvl.goal.targetArea.xMax})</div>
            {currentLvl.goal.loss ? (
              <div>💧 Air Drag: {currentLvl.goal.loss.min} – {currentLvl.goal.loss.max} eV</div>
            ) : (
              <div>💧 Clear air pass</div>
            )}
          </div>
        )}
      </div>

      {/* Win Note & Next Level Banner */}
      {isHit && (
        <div
          style={{
            background: '#E8F8F0',
            border: '1px solid #81C784',
            borderRadius: 6,
            padding: '8px 10px',
            fontSize: 12.5,
            lineHeight: 1.45,
            color: '#1B5E20',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 2 }}>{currentLvl.winNote}</div>
          {nextLevel && (
            <button
              onClick={handleNextLevel}
              style={{
                marginTop: 6,
                border: 'none',
                background: '#1565C0',
                color: '#FFF',
                borderRadius: 5,
                padding: '5px 14px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              Next Level: {nextLevel.name} →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Goal } from '../engine/types';

interface DetectorLegendProps {
  goal: Goal;
  activeBand?: string;
  exitAngle?: number | null;
}

export const DetectorLegend: React.FC<DetectorLegendProps> = ({
  goal,
  activeBand,
}) => {
  const currentTargetName = goal.targetArea.name;

  const targetCards = [
    {
      name: 'Home',
      icon: '🏠',
      color: '#4CAF50',
      location: 'Center Floor Bar (x: 440–520)',
      desc: 'Gentle grazing parachute drift into the center safe landing bar.',
    },
    {
      name: 'Treehouse',
      icon: '🌳',
      color: '#8BC34A',
      location: 'Mid-Flank Bar (x: 560–680)',
      desc: 'Moderate electrostatic deflection into the mid-field landing bar.',
    },
    {
      name: 'Castle',
      icon: '🏰',
      color: '#FF9800',
      location: 'Far-Flank Bar (x: 650–780)',
      desc: 'Sharp Coulomb bank curve into the far safe landing bar.',
    },
    {
      name: 'Boomerang',
      icon: '🪃',
      color: '#E53935',
      location: 'Ceiling Docking Bar (y ≤ 30)',
      desc: 'Near head-on rebound floating back up to the upper extraction bar.',
    },
  ];

  return (
    <div
      style={{
        background: '#E8F4FD',
        border: '1px solid #90CAF9',
        borderRadius: 8,
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1A3A5C', letterSpacing: '0.04em' }}>
          🪂 SAFE LANDING BARS GUIDE
        </div>
        {activeBand && (
          <div style={{ fontSize: 12, color: '#3A6A9A' }}>
            Last drop:{' '}
            <span style={{ fontWeight: 700, color: '#1A3A5C' }}>
              {activeBand}
            </span>
          </div>
        )}
      </div>

      {/* Zone Cards */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {targetCards.map((card) => {
          const isCurrentTarget = card.name.toLowerCase() === currentTargetName.toLowerCase();
          const isLast = activeBand?.toLowerCase() === card.name.toLowerCase();

          return (
            <div
              key={card.name}
              style={{
                flex: '1 1 auto',
                minWidth: 120,
                background: isCurrentTarget ? 'rgba(200, 240, 210, 0.4)' : '#F0F8FF',
                border: `2px solid ${isCurrentTarget ? '#00C853' : isLast ? card.color : '#B0C4D8'}`,
                borderRadius: 8,
                padding: '6px 8px',
                position: 'relative',
              }}
            >
              {isCurrentTarget && (
                <div style={{ position: 'absolute', top: 3, right: 4, fontSize: 9, fontWeight: 800, color: '#1B5E20' }}>
                  🪂 SAFE TARGET
                </div>
              )}
              <div style={{ fontSize: 16, lineHeight: 1, marginBottom: 2 }}>{card.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1A3A5C' }}>{card.name}</div>
              <div style={{ fontSize: 10, fontWeight: isCurrentTarget ? 700 : 500, color: isCurrentTarget ? '#E65100' : '#5B7FA6', marginBottom: 2 }}>
                {isCurrentTarget ? `Target: x: ${goal.targetArea.xMin}–${goal.targetArea.xMax}` : card.location}
              </div>
              <div style={{ fontSize: 10.5, color: '#3A6A9A' }}>{card.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

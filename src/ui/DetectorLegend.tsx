import React from 'react';
import { DETECTOR_BANDS } from '../engine/constants';
import { Goal } from '../engine/types';

interface DetectorLegendProps { goal: Goal; activeBand?: string; exitAngle?: number | null; }

export const DetectorLegend: React.FC<DetectorLegendProps> = ({ goal, activeBand, exitAngle }) => (
  <div style={{ background: '#0F172A', border: '1px solid #334155', borderRadius: 8, padding: '10px 12px' }}>
    <div style={{ color: '#E2E8F0', fontSize: 12, fontWeight: 800, marginBottom: 7 }}>
      ANGULAR DETECTORS {exitAngle != null && `· LAST |θ| ${exitAngle.toFixed(1)}°`}
    </div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {DETECTOR_BANDS.map((band) => {
        const target = goal.angle.min < band.a1 && goal.angle.max > band.a0;
        const active = activeBand === band.id;
        return <div key={band.id} style={{ flex: 1, minWidth: 105, padding: 7, borderRadius: 6,
          border: `2px solid ${target ? '#FBBF24' : active ? band.color : '#334155'}`, color: band.color }}>
          <div style={{ fontWeight: 800, fontSize: 12 }}>{band.id}</div>
          <div style={{ fontSize: 10 }}>{band.a0}–{band.a1}°</div>
        </div>;
      })}
    </div>
  </div>
);

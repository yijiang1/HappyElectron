import React from 'react';
import { Goal } from '../engine/types';

interface DetectorLegendProps { goal: Goal; landingX?: number | null; }

export const DetectorLegend: React.FC<DetectorLegendProps> = ({ goal, landingX }) => (
  <div style={{ background: '#0F172A', border: '1px solid #334155', borderRadius: 8, padding: '10px 12px', color: '#E2E8F0' }}>
    <strong>🪂 SAFE LANDING BAR · x {goal.landing.min}–{goal.landing.max}</strong>
    <div style={{ fontSize: 12, marginTop: 7 }}>Land inside the green landing bar.
      {landingX != null && ` Last landing: x ${landingX.toFixed(1)}.`}
    </div>
  </div>
);

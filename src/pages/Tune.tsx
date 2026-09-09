import React, { useState, useEffect, useRef } from 'react';
import { LEVELS } from '../levels';
import { simulateShot } from '../engine/integrate';
import { Scene, Goal } from '../engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/constants';
import { RefreshCw } from 'lucide-react';

export const Tune: React.FC = () => {
  const [selectedLevelId, setSelectedLevelId] = useState<string>(LEVELS[0].id);
  const [customGoal, setCustomGoal] = useState<Goal>(LEVELS[0].goal);
  const [isSweeping, setIsSweeping] = useState<boolean>(false);
  const [sweepStats, setSweepStats] = useState<{
    totalCells: number;
    hitCells: number;
    targetOnlyCells: number;
    lossOnlyCells: number;
    absorbedCells: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentLvl = LEVELS.find((l) => l.id === selectedLevelId) || LEVELS[0];

  useEffect(() => {
    setCustomGoal(currentLvl.goal);
  }, [selectedLevelId, currentLvl]);

  const runSweep = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsSweeping(true);

    // Canvas size
    const minEnergy = currentLvl.beam?.minEnergy ?? 20;
    const maxEnergy = currentLvl.beam?.maxEnergy ?? 300;
    const energyStep = currentLvl.beam?.energyStep ?? 5;
    const minImpact = currentLvl.beam?.minImpact ?? -150;
    const maxImpact = currentLvl.beam?.maxImpact ?? 150;
    const impactStep = Math.max(1, currentLvl.beam?.impactStep ?? 1);
    const energySteps = Math.floor((maxEnergy - minEnergy) / energyStep) + 1;
    const impactSteps = Math.floor((maxImpact - minImpact) / impactStep) + 1;
    const width = 570;
    const height = 303;
    canvas.width = width;
    canvas.height = height;

    const cellW = width / energySteps;
    const cellH = height / impactSteps;

    const scene: Scene = {
      atoms: currentLvl.atoms,
      bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
    };

    let hitCount = 0;
    let targetOnlyCount = 0;
    let lossOnlyCount = 0;
    let absorbedCount = 0;
    const total = energySteps * impactSteps;

    // Headless sweep
    for (let ei = 0; ei < energySteps; ei++) {
      const energyKeV = minEnergy + ei * energyStep;
      for (let bi = 0; bi < impactSteps; bi++) {
        const impactPm = minImpact + bi * impactStep;
        const res = simulateShot(scene, { energyKeV, impactPm }, customGoal, { recordTrail: false });

        const isHit = res.marker?.hit ?? false;
        const isAbsorbed = res.outcome === 'absorbed';

        let color = '#0D223A'; // Miss

        if (isAbsorbed) {
          absorbedCount++;
          color = '#C62828'; // Absorbed / Splat
        } else if (isHit) {
          hitCount++;
          color = '#2E7D32'; // Win (Both Target Area & Loss match)
        } else {
          // Check if target only or loss only
          const targetMatch = res.evaluation?.targetMatch ?? false;

          const lossMatch = customGoal.loss
            ? res.lossEV >= customGoal.loss.min - 1e-4 && res.lossEV <= customGoal.loss.max + 1e-4
            : true;

          if (targetMatch) {
            targetOnlyCount++;
            color = '#FFB300'; // Amber: Target matched
          } else if (lossMatch && customGoal.loss) {
            lossOnlyCount++;
            color = '#0288D1'; // Blue: Loss matched
          }
        }

        ctx.fillStyle = color;
        ctx.fillRect(ei * cellW, bi * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    setSweepStats({
      totalCells: total,
      hitCells: hitCount,
      targetOnlyCells: targetOnlyCount,
      lossOnlyCells: lossOnlyCount,
      absorbedCells: absorbedCount,
    });
    setIsSweeping(false);
  };

  useEffect(() => {
    runSweep();
  }, [selectedLevelId, customGoal]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Controls */}
      <div
        style={{
          background: '#E8F4FD',
          borderRadius: 8,
          padding: '12px 16px',
          border: '1px solid #90CAF9',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: '#1A3A5C' }}>
            SELECT LEVEL TO TUNE:
          </label>
          <select
            value={selectedLevelId}
            onChange={(e) => setSelectedLevelId(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #90CAF9',
              background: '#FFFFFF',
              color: '#1A3A5C',
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}: {l.name} ({l.worldName || `World ${l.world}`})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={runSweep}
          disabled={isSweeping}
          style={{
            background: '#1565C0',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 6,
            padding: '7px 14px',
            fontSize: 13,
            fontWeight: 700,
            cursor: isSweeping ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <RefreshCw size={14} /> {isSweeping ? 'Sweeping Grid…' : 'Re-run Parameter Sweep'}
        </button>
      </div>

      {/* Main Heatmap & Controls Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 1.4fr) minmax(280px, 1fr)',
          gap: 14,
        }}
      >
        {/* Heatmap Card */}
        <div
          style={{
            background: '#E8F4FD',
            borderRadius: 8,
            padding: 16,
            border: '1px solid #90CAF9',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#1A3A5C' }}>
              SOLUTION REGION HEATMAP (POWER vs AIM OFFSET)
            </span>
            {sweepStats && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: sweepStats.hitCells >= 40 ? '#2E7D32' : '#C62828',
                  background: sweepStats.hitCells >= 40 ? '#E8F8F0' : '#FFEBEE',
                  padding: '2px 8px',
                  borderRadius: 4,
                  border: `1px solid ${sweepStats.hitCells >= 40 ? '#81C784' : '#EF9A9A'}`,
                }}
              >
                {sweepStats.hitCells >= 40 ? '✓ Solvability Margin OK' : '⚠ Narrow Solution Margin'}
              </span>
            )}
          </div>

          <div
            style={{
              position: 'relative',
              background: '#0D223A',
              borderRadius: 8,
              overflow: 'hidden',
              border: '2px solid #1E4976',
            }}
          >
            <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
          </div>

          {/* Axes labels & legend */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#3A6A9A' }}>
            <span>← {currentLvl.beam?.minEnergy ?? 20} keV</span>
            <span>LAUNCH POWER AXIS →</span>
            <span>{currentLvl.beam?.maxEnergy ?? 300} keV →</span>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11.5, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 12, height: 12, background: '#2E7D32', borderRadius: 2 }} />
              <strong style={{ color: '#1A3A5C' }}>Goal Cleared (Winning Region)</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 12, height: 12, background: '#FFB300', borderRadius: 2 }} />
              <span style={{ color: '#1A3A5C' }}>Target Match Only</span>
            </div>
            {customGoal.loss && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 12, height: 12, background: '#0288D1', borderRadius: 2 }} />
                <span style={{ color: '#1A3A5C' }}>Energy-Loss Match Only</span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 12, height: 12, background: '#C62828', borderRadius: 2 }} />
              <span style={{ color: '#1A3A5C' }}>Absorbed / Splat (&gt; 60 eV)</span>
            </div>
          </div>
        </div>

        {/* Goal Tuning Controls */}
        <div
          style={{
            background: '#E8F4FD',
            borderRadius: 8,
            padding: 16,
            border: '1px solid #90CAF9',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#1A3A5C' }}>
            INTERACTIVE GOAL WINDOW TUNER
          </div>

          {/* Landing target window */}
          <div style={{ background: '#D2E8F8', padding: 10, borderRadius: 6 }}>
            <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6, color: '#1A3A5C' }}>
              Landing X Window: [{customGoal.landing.min}, {customGoal.landing.max}]
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, color: '#1A3A5C' }}>
              <span style={{ fontSize: 11, width: 45 }}>Min:</span>
              <input
                type="range"
                min={24}
                max={936}
                step={1}
                value={customGoal.landing.min}
                onChange={(e) =>
                  setCustomGoal((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, min: Math.min(Number(e.target.value), prev.landing.max) },
                  }))
                }
                style={{ flex: 1, accentColor: '#1565C0' }}
              />
              <span style={{ fontSize: 11, width: 40 }}>{customGoal.landing.min}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#1A3A5C' }}>
              <span style={{ fontSize: 11, width: 45 }}>Max:</span>
              <input
                type="range"
                min={24}
                max={936}
                step={1}
                value={customGoal.landing.max}
                onChange={(e) =>
                  setCustomGoal((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, max: Math.max(Number(e.target.value), prev.landing.min) },
                  }))
                }
                style={{ flex: 1, accentColor: '#1565C0' }}
              />
              <span style={{ fontSize: 11, width: 40 }}>{customGoal.landing.max}</span>
            </div>
          </div>

          {/* Loss Window */}
          {customGoal.loss ? (
            <div style={{ background: '#D2E8F8', padding: 10, borderRadius: 6 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6, color: '#1A3A5C' }}>
                Energy-Loss Window (ΔE): [{customGoal.loss.min} eV, {customGoal.loss.max} eV]
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, color: '#1A3A5C' }}>
                <span style={{ fontSize: 11, width: 45 }}>Min:</span>
                <input
                  type="range"
                  min={0}
                  max={55}
                  value={customGoal.loss.min}
                  onChange={(e) =>
                    setCustomGoal((prev) => ({
                      ...prev,
                      loss: { min: Math.min(Number(e.target.value), prev.loss?.max ?? 60), max: prev.loss?.max ?? 60 },
                    }))
                  }
                  style={{ flex: 1, accentColor: '#1565C0' }}
                />
                <span style={{ fontSize: 11, width: 35 }}>{customGoal.loss.min} eV</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#1A3A5C' }}>
                <span style={{ fontSize: 11, width: 45 }}>Max:</span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={customGoal.loss.max}
                  onChange={(e) =>
                    setCustomGoal((prev) => ({
                      ...prev,
                      loss: { min: prev.loss?.min ?? 0, max: Math.max(Number(e.target.value), prev.loss?.min ?? 0) },
                    }))
                  }
                  style={{ flex: 1, accentColor: '#1565C0' }}
                />
                <span style={{ fontSize: 11, width: 35 }}>{customGoal.loss.max} eV</span>
              </div>
            </div>
          ) : (
            <button
              onClick={() =>
                setCustomGoal((prev) => ({
                  ...prev,
                  loss: { min: 10, max: 30 },
                }))
              }
              style={{
                background: '#C8DDF0',
                border: '1px solid #90CAF9',
                color: '#1A3A5C',
                padding: '6px 10px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              + Add Energy-Loss Requirement
            </button>
          )}

          {/* Solution Region Stats */}
          {sweepStats && (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #B8D4EC',
                color: '#1A3A5C',
                padding: 10,
                borderRadius: 6,
                fontSize: 12,
                lineHeight: 1.6,
              }}
            >
              <div>
                Winning Solutions: <strong>{sweepStats.hitCells}</strong> / {sweepStats.totalCells} cells (
                {((sweepStats.hitCells / sweepStats.totalCells) * 100).toFixed(1)}% of grid)
              </div>
              <div>Target Hits: {sweepStats.targetOnlyCells} cells</div>
              <div>Energy-Loss Hits: {sweepStats.lossOnlyCells} cells</div>
              <div>Absorbed: {sweepStats.absorbedCells} cells</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

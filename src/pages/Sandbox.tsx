import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useGame } from '../game/store';
import { Atom, Scene, BeamParams } from '../engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT, CENTER_X, CENTER_Y } from '../engine/constants';
import { simulateShot } from '../engine/integrate';
import { SceneCanvas } from '../render/SceneCanvas';
import { TrailCanvas } from '../render/TrailCanvas';
import { TrajectoryPlayback } from '../render/playback';
import { BeamControls } from '../ui/BeamControls';
import { sound } from '../audio/sound';
import { Plus, Trash2, Share2, Play } from 'lucide-react';

const PRESET_ELEMENTS = [
  { name: 'Tiny (Z=6)', Z: 6, label: '🟢 Tiny (Z=6)' },
  { name: 'Small (Z=14)', Z: 14, label: '🟢 Small (Z=14)' },
  { name: 'Medium (Z=29)', Z: 29, label: '😠 Medium (Z=29)' },
  { name: 'Big Boss (Z=79)', Z: 79, label: '😠 Big (Z=79)' },
  { name: 'Mega Boss (Z=92)', Z: 92, label: '😠 Mega (Z=92)' },
];

export const Sandbox: React.FC = () => {
  const { state, dispatch } = useGame();
  const [atoms, setAtoms] = useState<Atom[]>([
    { x: CENTER_X, y: CENTER_Y, Z: 79, cloud: true, label: '😠 Big Proton' },
  ]);
  const [selectedAtomIndex, setSelectedAtomIndex] = useState<number | null>(0);
  const [ghostTrails, setGhostTrails] = useState<Float32Array[]>([]);
  const [activeTrail, setActiveTrail] = useState<Float32Array | null>(null);
  const [activePointCount, setActivePointCount] = useState<number>(0);
  const [currentLoss, setCurrentLoss] = useState<number>(0);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [isFiring, setIsFiring] = useState<boolean>(false);
  const [activeResult, setActiveResult] = useState<ReturnType<typeof simulateShot> | null>(null);

  const playbackRef = useRef<TrajectoryPlayback | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Load from URL hash if present
  useEffect(() => {
    try {
      const hash = window.location.hash;
      if (hash.startsWith('#sandbox=')) {
        const json = decodeURIComponent(hash.replace('#sandbox=', ''));
        const parsed = JSON.parse(json);
        if (Array.isArray(parsed)) {
          setAtoms(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleShare = () => {
    const json = JSON.stringify(atoms);
    const url = `${window.location.origin}${window.location.pathname}#sandbox=${encodeURIComponent(json)}`;
    navigator.clipboard.writeText(url).then(() => {
      alert('Playground URL copied to clipboard! Anyone with this link can play your setup.');
    }).catch(() => {
      prompt('Copy this URL to share your playground setup:', url);
    });
  };

  const addAtom = (Z: number, label: string) => {
    const newAtom: Atom = {
      x: CENTER_X + (Math.random() * 100 - 50),
      y: CENTER_Y + (Math.random() * 100 - 50),
      Z,
      cloud: true,
      label,
    };
    setAtoms((prev) => [...prev, newAtom]);
    setSelectedAtomIndex(atoms.length);
  };

  const removeSelectedAtom = () => {
    if (selectedAtomIndex === null) return;
    setAtoms((prev) => prev.filter((_, idx) => idx !== selectedAtomIndex));
    setSelectedAtomIndex(null);
  };

  const handleFire = useCallback(() => {
    if (isFiring) return;

    const scene: Scene = {
      atoms,
      bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
    };

    const beam: BeamParams = {
      energyKeV: state.energy,
      impactPm: state.impact,
    };

    const shotResult = simulateShot(scene, beam);

    setIsFiring(true);
    setActiveResult(shotResult);
    setActiveTrail(shotResult.trail);
    setActivePointCount(1);
    setCurrentLoss(0);
    setIsFinished(false);

    sound.startFlight(shotResult.initialSpeed);

    playbackRef.current = new TrajectoryPlayback(shotResult, {
      speedMultiplier: state.settings.speedMultiplier,
      reducedMotion: state.settings.reducedMotion,
      onFrame: (count, loss, speed) => {
        setActivePointCount(count);
        setCurrentLoss(loss);
        sound.updateFlightPitch(speed);
      },
      onComplete: () => {
        sound.stopFlight();
        setIsFinished(true);
        setIsFiring(false);

        if (shotResult.outcome === 'absorbed') {
          sound.playAbsorbed();
        } else {
          sound.playHit(shotResult.band);
        }

        setGhostTrails((prev) => [...prev.slice(-3), shotResult.trail]);
      },
    });

    playbackRef.current.start();
  }, [isFiring, atoms, state.energy, state.impact, state.settings]);

  const isDraggingAtomRef = useRef<boolean>(false);
  const isDraggingDropRigRef = useRef<boolean>(false);

  // Helper to map clientX to impact parameter pm (-150 to +150)
  const updateImpactFromClientX = useCallback(
    (clientX: number) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      const scaleX = WORLD_WIDTH / rect.width;
      const clickX = (clientX - rect.left) * scaleX;
      const newImpact = Math.round(Math.max(-150, Math.min(150, clickX - 480)));
      dispatch({ type: 'SET_IMPACT', impact: newImpact });
    },
    [dispatch]
  );

  // Click & drag atoms or drop rig on viewport
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleX = WORLD_WIDTH / rect.width;
    const scaleY = WORLD_HEIGHT / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Check if clicked in top drop rig region (y <= 65)
    if (clickY <= 65) {
      isDraggingDropRigRef.current = true;
      updateImpactFromClientX(e.clientX);
      return;
    }

    // Find clicked atom
    const clickedIdx = atoms.findIndex((a) => {
      const dx = a.x - clickX;
      const dy = a.y - clickY;
      return Math.hypot(dx, dy) <= 24;
    });

    if (clickedIdx !== -1) {
      setSelectedAtomIndex(clickedIdx);
      isDraggingAtomRef.current = true;
    } else {
      setSelectedAtomIndex(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDraggingDropRigRef.current && !isFiring) {
      updateImpactFromClientX(e.clientX);
      return;
    }

    if (!isDraggingAtomRef.current || selectedAtomIndex === null) return;
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleX = WORLD_WIDTH / rect.width;
    const scaleY = WORLD_HEIGHT / rect.height;
    const clickX = Math.round(Math.max(60, Math.min(WORLD_WIDTH - 60, (e.clientX - rect.left) * scaleX)));
    const clickY = Math.round(Math.max(60, Math.min(WORLD_HEIGHT - 60, (e.clientY - rect.top) * scaleY)));

    setAtoms((prev) =>
      prev.map((a, idx) => (idx === selectedAtomIndex ? { ...a, x: clickX, y: clickY } : a))
    );
  };

  const handleMouseUp = () => {
    isDraggingAtomRef.current = false;
    isDraggingDropRigRef.current = false;
  };

  const selectedAtom = selectedAtomIndex !== null ? atoms[selectedAtomIndex] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Simulation Viewport */}
      <div
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        style={{
          borderRadius: 12,
          overflow: 'hidden',
          border: '3px solid #64B5F6',
          boxShadow: '0 4px 16px rgba(100, 180, 240, 0.3)',
          position: 'relative',
          width: '100%',
          aspectRatio: '960 / 540',
          background: '#87CEEB',
          cursor: isDraggingAtomRef.current || isDraggingDropRigRef.current ? 'grabbing' : 'default',
        }}
      >
        <SceneCanvas
          atoms={atoms}
          goal={{ targetArea: { name: 'Home', icon: '🏠', xMin: 400, xMax: 560, side: 'bottom' } }}
          impactPm={state.impact}
        />
        <TrailCanvas
          ghostTrails={ghostTrails}
          activeTrail={activeTrail}
          activePointCount={activePointCount}
          currentLoss={currentLoss}
          marker={activeResult?.marker || null}
          isFinished={isFinished}
        />
      </div>

      {/* Playground Controls Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 1.2fr) minmax(280px, 1.3fr) minmax(240px, 1fr)',
          gap: 14,
        }}
      >
        {/* Proton Management Panel */}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#1A3A5C' }}>
              PROTON PLAYGROUND ({atoms.length} {atoms.length === 1 ? 'proton' : 'protons'})
            </span>
            <button
              onClick={handleShare}
              title="Share Setup via URL"
              style={{
                background: '#1565C0',
                color: '#FFF',
                border: 'none',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Share2 size={12} /> Share
            </button>
          </div>

          <div style={{ fontSize: 11.5, color: '#3A6A9A' }}>
            Click & drag protons directly in the arena to reposition them!
          </div>

          {/* Add Protons */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#1A3A5C', marginBottom: 4 }}>
              ADD PROTON OBSTACLE
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {PRESET_ELEMENTS.map((el) => (
                <button
                  key={el.Z}
                  onClick={() => addAtom(el.Z, el.label)}
                  style={{
                    background: '#C8DDF0',
                    border: '1px solid #90CAF9',
                    borderRadius: 4,
                    padding: '3px 8px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    color: '#1A3A5C',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <Plus size={11} /> {el.name}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Proton Settings */}
          {selectedAtom ? (
            <div style={{ background: '#D2E8F8', borderRadius: 6, padding: '8px 10px', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <strong style={{ color: '#1A3A5C' }}>Selected Proton #{selectedAtomIndex! + 1}</strong>
                <button
                  onClick={removeSelectedAtom}
                  style={{
                    background: '#E53935',
                    color: '#FFF',
                    border: 'none',
                    borderRadius: 4,
                    padding: '2px 6px',
                    cursor: 'pointer',
                    fontSize: 11,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <Trash2 size={11} /> Remove
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 4, color: '#1A3A5C' }}>
                <label>Proton Power (Z):</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={selectedAtom.Z}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(120, Number(e.target.value)));
                    setAtoms((prev) =>
                      prev.map((a, idx) => (idx === selectedAtomIndex ? { ...a, Z: val, label: `Z=${val}` } : a))
                    );
                  }}
                  style={{ width: 50, padding: 2, borderRadius: 4, border: '1px solid #90CAF9' }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#1A3A5C' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!selectedAtom.cloud}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAtoms((prev) =>
                        prev.map((a, idx) => (idx === selectedAtomIndex ? { ...a, cloud: checked } : a))
                      );
                    }}
                  />
                  Enable Mud Zone
                </label>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 11.5, color: '#5B7FA6', fontStyle: 'italic' }}>
              Click any proton above to modify its properties.
            </div>
          )}
        </div>

        {/* Parachute Drop Controls */}
        <BeamControls />

        {/* Launch & Result Readout */}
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
          <button
            onClick={handleFire}
            disabled={isFiring}
            style={{
              padding: '13px 0',
              borderRadius: 8,
              border: '2px solid #00C853',
              background: isFiring ? '#81C784' : '#10B981',
              color: '#FFF',
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.06em',
              cursor: isFiring ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Play size={18} fill="#FFF" />
            {isFiring ? '🪂 WHEEE! ⚡' : '🪂 DROP ELECTRON!'}
          </button>

          <div
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
              background: '#0D223A',
              color: '#80D8FF',
              borderRadius: 6,
              padding: '9px 12px',
              minHeight: 76,
              lineHeight: 1.55,
              border: '1px solid #1E4976',
            }}
          >
            {activeResult ? (
              activeResult.outcome === 'absorbed' ? (
                <div style={{ color: '#FF8A80' }}>
                  <strong>💥 SPLAT! STUCK IN MUD</strong>
                  <div>Loss &gt; 60 eV</div>
                </div>
              ) : (
                <div>
                  <div>
                    scatter:&nbsp;
                    <strong style={{ color: '#FFF' }}>
                      {activeResult.exitAbsAngleDeg !== null
                        ? `${Math.round(activeResult.exitAbsAngleDeg * 10) / 10}°`
                        : '—'}
                    </strong>
                    &nbsp;→ <span style={{ color: '#FFD700' }}>{activeResult.band}</span>
                  </div>
                  <div>
                    mud toll:&nbsp;&nbsp;
                    <strong style={{ color: '#FFF' }}>
                      {Math.round(activeResult.lossEV * 10) / 10} eV
                    </strong>
                  </div>
                </div>
              )
            ) : (
              <div style={{ opacity: 0.8, color: '#B3E5FC' }}>Ready to launch</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

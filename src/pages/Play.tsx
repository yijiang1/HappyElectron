import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { simulateShot } from '../engine/integrate';
import { Scene, BeamParams, ExitMarker } from '../engine/types';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/constants';
import { SceneCanvas } from '../render/SceneCanvas';
import { TrailCanvas } from '../render/TrailCanvas';
import { TrajectoryPlayback } from '../render/playback';
import { LevelNavBar } from '../ui/LevelNavBar';
import { ControlDeck } from '../ui/ControlDeck';
import { sound } from '../audio/sound';
import { findLevelSolution } from '../engine/solution';
import confetti from 'canvas-confetti';

export const Play: React.FC = () => {
  const { state, dispatch } = useGame();
  const currentLvl = LEVELS.find((l) => l.id === state.currentLevelId) || LEVELS[0];
  const record = state.levelRecords[currentLvl.id];

  const [activeTrail, setActiveTrail] = useState<Float32Array | null>(null);
  const [activePointCount, setActivePointCount] = useState<number>(0);
  const [currentLoss, setCurrentLoss] = useState<number>(0);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [activeMarker, setActiveMarker] = useState<ExitMarker | null>(null);

  // Compute solution for the current level
  const solution = useMemo(() => findLevelSolution(currentLvl), [currentLvl]);
  // Default to showing solution guide for level 1 (or toggleable for any level)
  const [showSolutionGuide, setShowSolutionGuide] = useState<boolean>(true);

  // Auto-enable solution guide when entering level 1
  useEffect(() => {
    if (currentLvl.id === 'w1-01') {
      setShowSolutionGuide(true);
    }
  }, [currentLvl.id]);

  const solutionInfo = useMemo(() => {
    if (!solution) return null;
    return {
      energyKeV: solution.energyKeV,
      impactPm: solution.impactPm,
      angleDeg: solution.result.exitAbsAngleDeg || 0,
    };
  }, [solution, currentLvl]);

  const handleApplySolution = () => {
    if (!solution) return;
    dispatch({ type: 'SET_ENERGY', energy: solution.energyKeV });
    dispatch({ type: 'SET_IMPACT', impact: solution.impactPm });
  };

  const [isDraggingDropRig, setIsDraggingDropRig] = useState<boolean>(false);
  const [isHoveringDropRig, setIsHoveringDropRig] = useState<boolean>(false);

  const playbackRef = useRef<TrajectoryPlayback | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Helper to map clientX to impact parameter pm within level's allowed slot
  const updateImpactFromClientX = useCallback(
    (clientX: number) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      const minImp = currentLvl.beam?.minImpact ?? -150;
      const maxImp = currentLvl.beam?.maxImpact ?? 150;
      const scaleX = WORLD_WIDTH / rect.width;
      const clickX = (clientX - rect.left) * scaleX;
      const newImpact = Math.round(Math.max(minImp, Math.min(maxImp, clickX - 480)));
      dispatch({ type: 'SET_IMPACT', impact: newImpact });
    },
    [dispatch, currentLvl]
  );

  // Mouse & Touch Dragging Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.isFiring) return;
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleY = WORLD_HEIGHT / rect.height;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Allow dragging anywhere in the top area (y <= 120)
    if (clickY <= 120) {
      setIsDraggingDropRig(true);
      updateImpactFromClientX(e.clientX);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleY = WORLD_HEIGHT / rect.height;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (clickY <= 120 && !state.isFiring) {
      setIsHoveringDropRig(true);
    } else {
      setIsHoveringDropRig(false);
    }

    if (isDraggingDropRig && !state.isFiring) {
      updateImpactFromClientX(e.clientX);
    }
  };

  const handleMouseUp = () => {
    setIsDraggingDropRig(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (state.isFiring || e.touches.length === 0) return;
    const touch = e.touches[0];
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleY = WORLD_HEIGHT / rect.height;
    const clickY = (touch.clientY - rect.top) * scaleY;

    if (clickY <= 130) {
      setIsDraggingDropRig(true);
      updateImpactFromClientX(touch.clientX);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isDraggingDropRig && !state.isFiring && e.touches.length > 0) {
      updateImpactFromClientX(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = () => {
    setIsDraggingDropRig(false);
  };

  // Window-level event listeners for smooth drag continuation outside bounds
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isDraggingDropRig && !state.isFiring) {
        updateImpactFromClientX(e.clientX);
      }
    };
    const handleGlobalMouseUp = () => {
      setIsDraggingDropRig(false);
    };

    if (isDraggingDropRig) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDraggingDropRig, state.isFiring, updateImpactFromClientX]);

  // Reset visual trail state when level changes
  useEffect(() => {
    if (playbackRef.current) {
      playbackRef.current.cancel();
      playbackRef.current = null;
    }
    sound.stopFlight();
    setActiveTrail(null);
    setActivePointCount(0);
    setCurrentLoss(0);
    setIsFinished(false);
    setActiveMarker(null);
  }, [state.currentLevelId]);

  const handleFire = useCallback(() => {
    if (state.isFiring) return;

    const scene: Scene = {
      atoms: currentLvl.atoms,
      bounds: { w: WORLD_WIDTH, h: WORLD_HEIGHT },
    };

    const beam: BeamParams = {
      energyKeV: state.energy,
      impactPm: state.impact,
    };

    // Instant headless physics calculation
    const shotResult = simulateShot(scene, beam, currentLvl.goal);

    dispatch({ type: 'START_FIRE' });
    setActiveTrail(shotResult.trail);
    setActivePointCount(1);
    setCurrentLoss(0);
    setIsFinished(false);
    setActiveMarker(shotResult.marker);

    // Audio start
    sound.startFlight(shotResult.initialSpeed);

    // Launch playback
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

        // Sound trigger
        if (shotResult.outcome === 'absorbed') {
          sound.playAbsorbed();
        } else if (shotResult.marker?.hit) {
          sound.playHit(shotResult.band);
          // Fanfare confetti
          try {
            confetti({
              particleCount: 50,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#FFD700', '#FF9800', '#4CAF50', '#29B6F6'],
            });
          } catch {
            // ignore
          }
        } else {
          sound.playMiss();
        }

        dispatch({
          type: 'FINISH_SHOT',
          result: shotResult,
          levelId: currentLvl.id,
          par: currentLvl.par,
        });
      },
    });

    playbackRef.current.start();
  }, [state.isFiring, state.energy, state.impact, state.settings, currentLvl, dispatch]);

  // Spacebar to Launch, Arrow keys to adjust Aim and Power
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleFire();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const minImp = currentLvl.beam?.minImpact ?? -150;
        dispatch({ type: 'SET_IMPACT', impact: Math.max(minImp, state.impact - (e.shiftKey ? 5 : 1)) });
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        const maxImp = currentLvl.beam?.maxImpact ?? 150;
        dispatch({ type: 'SET_IMPACT', impact: Math.min(maxImp, state.impact + (e.shiftKey ? 5 : 1)) });
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        const maxE = currentLvl.beam?.maxEnergy ?? 300;
        dispatch({ type: 'SET_ENERGY', energy: Math.min(maxE, state.energy + (e.shiftKey ? 20 : 5)) });
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        const minE = currentLvl.beam?.minEnergy ?? 20;
        dispatch({ type: 'SET_ENERGY', energy: Math.max(minE, state.energy - (e.shiftKey ? 20 : 5)) });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFire, state.impact, state.energy, currentLvl, dispatch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* 1. Level Navigation & Progress Header */}
      <LevelNavBar />

      {/* 2. Microscope layout: chamber (left) + beam console (right) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.65fr) minmax(310px, 1fr)',
          gap: 12,
          alignItems: 'start',
        }}
      >
        {/* Game Simulation Viewport */}
        <div
          ref={viewportRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            borderRadius: 10,
            overflow: 'hidden',
            border: '3px solid #64B5F6',
            boxShadow: '0 4px 16px rgba(100, 180, 240, 0.3)',
            position: 'relative',
            width: '100%',
            aspectRatio: '960 / 540',
            background: '#87CEEB',
            cursor: isDraggingDropRig
              ? 'grabbing'
              : isHoveringDropRig && !state.isFiring
              ? 'ew-resize'
              : 'default',
            touchAction: 'none',
          }}
        >
          <SceneCanvas
            atoms={currentLvl.atoms}
            goal={currentLvl.goal}
            impactPm={state.impact}
          />
          <TrailCanvas
            ghostTrails={record?.ghostTrails || []}
            activeTrail={activeTrail}
            activePointCount={activePointCount}
            currentLoss={currentLoss}
            marker={activeMarker}
            isFinished={isFinished}
            solutionTrail={solution?.result.trail}
            solutionInfo={solutionInfo}
            showSolutionGuide={showSolutionGuide}
          />
        </div>

        {/* Right console: launch controls, solution guide, and detector readout */}
        <ControlDeck
          onFire={handleFire}
          currentLiveLoss={currentLoss}
          solution={solution}
          showSolutionGuide={showSolutionGuide}
          onToggleSolutionGuide={() => setShowSolutionGuide((prev) => !prev)}
          onApplySolution={handleApplySolution}
        />
      </div>
    </div>
  );
};

import React, { useRef, useEffect } from 'react';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/constants';
import { ExitMarker } from '../engine/types';
import { drawTrails } from './draw/trail';

interface TrailCanvasProps {
  ghostTrails: Float32Array[];
  activeTrail?: Float32Array | null;
  activePointCount?: number;
  currentLoss?: number;
  marker?: ExitMarker | null;
  isFinished?: boolean;
  solutionTrail?: Float32Array | null;
  solutionInfo?: {
    energyKeV: number;
    impactPm: number;
    angleDeg: number;
    targetName: string;
    targetIcon: string;
  } | null;
  showSolutionGuide?: boolean;
}

export const TrailCanvas: React.FC<TrailCanvasProps> = ({
  ghostTrails,
  activeTrail,
  activePointCount = 0,
  currentLoss = 0,
  marker,
  isFinished = false,
  solutionTrail,
  solutionInfo,
  showSolutionGuide = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== WORLD_WIDTH * dpr || canvas.height !== WORLD_HEIGHT * dpr) {
      canvas.width = WORLD_WIDTH * dpr;
      canvas.height = WORLD_HEIGHT * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    drawTrails(ctx, {
      ghostTrails,
      activeTrail,
      activePointCount,
      currentLoss,
      marker,
      isFinished,
      solutionTrail,
      solutionInfo,
      showSolutionGuide,
    });
    ctx.restore();
  }, [
    ghostTrails,
    activeTrail,
    activePointCount,
    currentLoss,
    marker,
    isFinished,
    solutionTrail,
    solutionInfo,
    showSolutionGuide,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
};

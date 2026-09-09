import React, { useRef, useEffect } from 'react';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/constants';
import { Atom, Goal } from '../engine/types';
import { drawScene } from './draw/scene';

interface SceneCanvasProps {
  atoms: Atom[];
  goal?: Goal;
  impactPm: number;
}

export const SceneCanvas: React.FC<SceneCanvasProps> = ({ atoms, goal, impactPm }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = WORLD_WIDTH * dpr;
    canvas.height = WORLD_HEIGHT * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    drawScene(ctx, { atoms, goal, impactPm });
    ctx.restore();
  }, [atoms, goal, impactPm]);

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

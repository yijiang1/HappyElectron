import React, { useEffect, useRef } from 'react';
import { Atom, Goal, Wall } from '../engine/types';
import { drawBody, drawCrate, drawMud } from './draw/bodies';
import { fitCanvas } from './draw/kit';
import { drawScene } from './draw/scene';

interface SceneCanvasProps {
  world: number;
  goal?: Goal;
  walls?: Wall[];
  /** Bodies frozen into the picture, for map thumbnails. In play they are drawn live by TrailCanvas. */
  atoms?: Atom[];
}

/** The painted backdrop. It only redraws when the level or the canvas size changes. */
export const SceneCanvas: React.FC<SceneCanvasProps> = ({ world, goal, walls, atoms }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(() => {
      const ctx = fitCanvas(canvas);
      drawScene(ctx, { world, goal, walls });
      atoms?.forEach((atom, seed) => {
        drawMud(ctx, atom, 0);
        if (atom.hidden) drawCrate(ctx, atom, 0, 0);
        else drawBody(ctx, atom, { t: 0, seed, look: null, near: 0, mood: 'idle' });
      });
    });
    observer.observe(canvas); // Also fires once straight away
    return () => observer.disconnect();
  }, [world, goal, walls, atoms]);

  return <canvas ref={canvasRef} aria-hidden="true" />;
};

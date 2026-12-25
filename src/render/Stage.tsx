import React, { useRef } from 'react';
import { CENTER_X, WORLD_HEIGHT, WORLD_WIDTH } from '../engine/constants';
import { Point } from '../engine/types';
import { bodyRadius } from './draw/bodies';
import { SceneCanvas } from './SceneCanvas';
import { TrailCanvas, TrailCanvasProps } from './TrailCanvas';

interface StageProps extends TrailCanvasProps {
  label: string;
  busy: boolean;
  onImpact: (impact: number) => void;
  /** Playground only: pick a body up, or press empty space to let go. */
  onPick?: (index: number | null) => void;
  onMove?: (index: number, to: Point) => void;
}

/** Presses this close to the rail grab the trolley right where you pressed. */
const RAIL_ZONE = 110;

export const Stage = React.forwardRef<HTMLDivElement, StageProps>(({ label, busy, onImpact, onPick, onMove, ...view }, ref) => {
  const drag = useRef<{ body: number; dx: number; dy: number } | null>(null);

  const toWorld = (e: React.PointerEvent<HTMLDivElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - box.left) * WORLD_WIDTH / box.width, y: (e.clientY - box.top) * WORLD_HEIGHT / box.height };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || busy) return;
    const { body, dx, dy } = drag.current;
    const p = toWorld(e);
    if (body < 0) onImpact(Math.round(p.x + dx - CENTER_X));
    else onMove?.(body, { x: Math.round(p.x + dx), y: Math.round(p.y + dy) });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy || e.button !== 0) return;
    const p = toWorld(e);
    const body = onPick ? view.atoms.findIndex((a) => Math.hypot(a.x - p.x, a.y - p.y) <= bodyRadius(a.Z) + 12) : -1;
    if (body < 0 && onPick && p.y > RAIL_ZONE) {
      onPick(null);
      return;
    }
    if (body >= 0) onPick!(body);
    const grabbed = body >= 0 ? view.atoms[body]
      // Away from the rail the trolley moves with your finger instead of jumping to it.
      : { x: p.y > RAIL_ZONE ? CENTER_X + view.impact : p.x, y: p.y };
    drag.current = { body, dx: grabbed.x - p.x, dy: grabbed.y - p.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };

  return (
    <div className="stage-fit">
      <div className="stage" ref={ref} role="img" aria-label={label} data-busy={busy || undefined}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <SceneCanvas world={view.world} goal={view.goal} walls={view.walls} />
        <TrailCanvas {...view} />
      </div>
    </div>
  );
});
Stage.displayName = 'Stage';

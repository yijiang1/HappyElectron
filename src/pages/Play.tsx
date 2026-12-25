import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { CENTER_X, FLOOR_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../engine/constants';
import { Atom } from '../engine/types';
import { coachLine } from '../game/coach';
import { useGame } from '../game/store';
import { getLevelById, LEVELS } from '../levels';
import { Stage } from '../render/Stage';
import { Flight, useFlight } from '../render/useFlight';
import { ControlDeck } from '../ui/ControlDeck';
import { LevelNavBar, WorldMap } from '../ui/LevelNavBar';
import { WinCard } from '../ui/WinCard';

/** A crate opens once an electron has passed this close, in pm. */
const REVEAL_DISTANCE = 90;
/** Long enough to enjoy the landing before the win card arrives, in ms. */
const LANDING_PAUSE = 1000;
const NOTHING: ReadonlySet<number> = new Set();

const describe = (atom: Atom) =>
  `${atom.hidden ? 'crate' : atom.Z < 0 ? 'bouncer' : 'proton'} at ${atom.x - CENTER_X} pm, ${atom.y} down`;

export const Play: React.FC = () => {
  const { state, dispatch } = useGame();
  const { settings, energy, impact, isFiring, lastShot } = state;
  const level = getLevelById(state.currentLevelId)!;
  const record = state.levelRecords[level.id];
  const ghosts = record?.ghostTrails ?? [];
  const won = !!lastShot?.result.marker?.hit;

  const { flight, launch, skip, clear } = useFlight(settings);
  const stageRef = useRef<HTMLDivElement>(null);
  const [collected, setCollected] = useState(0);
  const [revealed, setRevealed] = useState(NOTHING);
  const [showCard, setShowCard] = useState(false);
  const [showMap, setShowMap] = useState(false);

  // Before paint, so the old flight never flashes up on the new level.
  useLayoutEffect(() => {
    clear();
    setCollected(0);
    setRevealed(NOTHING);
    setShowCard(false);
  }, [level.id, clear]);

  useEffect(() => {
    if (!won) return;
    const timer = setTimeout(() => setShowCard(true), settings.reducedMotion ? 0 : LANDING_PAUSE);
    return () => clearTimeout(timer);
  }, [won, settings.reducedMotion]);

  const onLand = ({ result, pickups, passes }: Flight) => {
    const stars = pickups.filter((at) => at >= 0).length;
    const hit = !!result.marker?.hit;
    dispatch({ type: 'FINISH_SHOT', result, levelId: level.id, stars });
    const opened = level.atoms.flatMap((atom, i) => (atom.hidden && (hit || passes[i].distance < REVEAL_DISTANCE) ? [i] : []));
    if (opened.length) setRevealed((seen) => new Set([...seen, ...opened]));
    if (settings.reducedMotion) return;
    if (hit) {
      const box = stageRef.current!.getBoundingClientRect();
      confetti({
        particleCount: 40 + stars * 35,
        spread: 75,
        startVelocity: 38,
        origin: {
          x: (box.left + (box.width * result.landingX!) / WORLD_WIDTH) / window.innerWidth,
          y: (box.top + (box.height * FLOOR_Y) / WORLD_HEIGHT) / window.innerHeight,
        },
        colors: ['#ffd23c', '#ff6b57', '#4be38a', '#5cc8ff', '#ffffff'],
      });
    } else if (result.outcome !== 'exited') {
      stageRef.current!.animate(
        [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translate(${x}px, ${Math.abs(x) / 2}px)` })), 300);
    }
  };

  const fire = () => {
    if (isFiring) return skip();
    if (won) return setShowCard(true);
    setCollected(0);
    dispatch({ type: 'START_FIRE' });
    launch(level, { energyKeV: energy, impactPm: impact }, level.goal, level.stars, { onStar: setCollected, onLand });
  };

  const again = () => {
    setShowCard(false);
    clear();
    dispatch({ type: 'CLEAR_LAST_SHOT' });
  };

  const next = () => {
    const following = LEVELS[LEVELS.indexOf(level) + 1];
    if (following) return dispatch({ type: 'SET_LEVEL', levelId: following.id });
    again();
    setShowMap(true);
  };

  return (
    <div className="play">
      <LevelNavBar flying={isFiring} collected={collected} onMap={() => setShowMap(true)}
        onRestart={() => { clear(); dispatch({ type: 'RESET_LEVEL', levelId: level.id }); }} />
      <Stage ref={stageRef} busy={isFiring || won}
        label={`Arena. Landing pad from ${level.goal.landing.min - CENTER_X} to ${level.goal.landing.max - CENTER_X} pm. ${level.atoms.map(describe).join('. ')}.`}
        onImpact={(value) => dispatch({ type: 'SET_IMPACT', impact: value })}
        world={level.world} atoms={level.atoms} walls={level.walls} stars={level.stars} goal={level.goal}
        impact={impact} slot={{ min: level.beam.minImpact, max: level.beam.maxImpact }}
        ghosts={ghosts} flight={flight} revealed={revealed}
        showGuide={settings.showAimGuide} coachDrag={Object.keys(state.levelRecords).length === 0} calm={settings.reducedMotion} />
      <ControlDeck beam={level.beam} energy={energy} impact={impact} flying={isFiring} onFire={fire}
        tried={ghosts.length ? record.shotLogs.slice(-ghosts.length) : []}
        message={lastShot ? coachLine(lastShot, level) : level.brief}
        tone={!lastShot ? 'brief' : won ? 'good' : 'bad'}
        onEnergy={(value) => dispatch({ type: 'SET_ENERGY', energy: value })}
        onImpact={(value) => dispatch({ type: 'SET_IMPACT', impact: value })} />
      {showCard && lastShot && (
        <WinCard level={level} shot={lastShot} isLast={level === LEVELS[LEVELS.length - 1]} onAgain={again} onNext={next} />
      )}
      {showMap && <WorldMap onClose={() => setShowMap(false)} />}
    </div>
  );
};

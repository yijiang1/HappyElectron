import React from 'react';
import { Check, ChevronLeft, ChevronRight, Eraser, Map, RotateCcw, Star } from 'lucide-react';
import { ABSORB_EV } from '../engine/constants';
import { useGame } from '../game/store';
import { getLevelById, getLevelsByWorld, LEVELS, WORLDS } from '../levels';
import { SceneCanvas } from '../render/SceneCanvas';
import { Modal } from './Modal';
import { Stars } from './Stars';

const useStarTotal = () => {
  const { levelRecords } = useGame().state;
  return `${LEVELS.reduce((sum, level) => sum + (levelRecords[level.id]?.stars ?? 0), 0)}/${LEVELS.length * 3}`;
};

/** Every level, open from the start. */
export const WorldMap: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { state, dispatch } = useGame();
  return (
    <Modal title="World map" className="map" onClose={onClose}
      actions={<span className="total"><Star size={18} className="star on" aria-hidden="true" /> {useStarTotal()}</span>}>
      {WORLDS.map((world) => (
        <section key={world.id} className="map-world" data-world={world.id}>
          <header><h3>{world.name}</h3><p>{world.desc}</p></header>
          <div className="map-levels">
            {getLevelsByWorld(world.id).map((level) => {
              const record = state.levelRecords[level.id];
              const current = level.id === state.currentLevelId;
              return (
                <button key={level.id} className="map-level" aria-current={current || undefined} data-autofocus={current || undefined}
                  onClick={() => { dispatch({ type: 'SET_LEVEL', levelId: level.id }); onClose(); }}>
                  <SceneCanvas world={level.world} goal={level.goal} walls={level.walls} atoms={level.atoms} />
                  <span className="map-name">{level.name}</span>
                  <span className="map-score">
                    <Stars count={record?.stars ?? 0} size={16} />
                    {record?.completed && <Check size={16} strokeWidth={3.5} aria-label="Cleared" />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Modal>
  );
};

interface LevelNavBarProps {
  flying: boolean;
  /** Stars picked up so far on this flight. */
  collected: number;
  onMap: () => void;
  onRestart: () => void;
}

/** Where you are, what the pad wants, and how it's going. */
export const LevelNavBar: React.FC<LevelNavBarProps> = ({ flying, collected, onMap, onRestart }) => {
  const { state, dispatch } = useGame();
  const index = LEVELS.findIndex((level) => level.id === state.currentLevelId);
  const level = getLevelById(state.currentLevelId)!;
  const record = state.levelRecords[level.id];
  const attempts = record?.currentAttempts ?? 0;
  const total = useStarTotal();
  const { loss } = level.goal;
  const muddy = state.lastShot?.result.lossEV;
  const go = (to: number) => dispatch({ type: 'SET_LEVEL', levelId: LEVELS[to].id });

  return (
    <nav className="strip" aria-label="Levels">
      <button className="btn map-button" onClick={onMap} disabled={flying} aria-label={`World map, ${total} stars`}>
        <Map size={20} /> <span className="total"><Star size={16} className="star on" aria-hidden="true" /> {total}</span>
      </button>
      <div className="strip-level">
        <button className="btn icon" onClick={() => go(index - 1)} disabled={flying || index === 0} aria-label="Previous level"><ChevronLeft size={22} /></button>
        <h1><small>{level.world}-{LEVELS.slice(0, index + 1).filter((l) => l.world === level.world).length}</small> {level.name}</h1>
        <button className="btn icon" onClick={() => go(index + 1)} disabled={flying || index === LEVELS.length - 1} aria-label="Next level"><ChevronRight size={22} /></button>
      </div>
      <div className="strip-facts">
        {loss && (
          <div className="gauge" style={{ '--from': loss.min / ABSORB_EV, '--to': loss.max / ABSORB_EV, '--at': Math.min(1, (muddy ?? 0) / ABSORB_EV) } as React.CSSProperties}>
            <span>Mud <b>{loss.min}–{loss.max} eV</b></span>
            <div className="gauge-bar" aria-hidden="true">{muddy !== undefined && <i />}</div>
          </div>
        )}
        <div className="fact"><span>{flying ? 'This flight' : 'Best'}</span><Stars count={flying ? collected : record?.stars ?? 0} size={20} /></div>
        <div className="fact"><span>Shots</span><b>{attempts}<small> / par {level.par}</small></b></div>
        <button className="btn icon" onClick={() => dispatch({ type: 'CLEAR_GHOSTS', levelId: level.id })}
          disabled={flying || !record?.ghostTrails.length} aria-label="Clear trails" title="Clear trails"><Eraser size={20} /></button>
        <button className="btn icon" onClick={onRestart} disabled={flying || attempts === 0} aria-label="Restart shot count" title="Restart shot count"><RotateCcw size={20} /></button>
      </div>
    </nav>
  );
};

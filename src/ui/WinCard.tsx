import React from 'react';
import { ArrowRight, Map, RotateCcw } from 'lucide-react';
import { golfLine } from '../game/coach';
import { LastShot } from '../game/types';
import { LevelData } from '../levels/schema';
import { Modal } from './Modal';
import { Stars } from './Stars';

interface WinCardProps {
  level: LevelData;
  shot: LastShot;
  isLast: boolean;
  onAgain: () => void;
  onNext: () => void;
}

export const WinCard: React.FC<WinCardProps> = ({ level, shot, isLast, onAgain, onNext }) => (
  <Modal title={shot.stars === 3 ? 'Perfect flight!' : 'Safe landing!'} className="win" onClose={onAgain}>
    <Stars count={shot.stars} size={58} />
    <p className="win-score">{golfLine(shot.attempts, level.par)}</p>
    <p>{level.winNote}</p>
    <div className="win-actions">
      <button className="btn" onClick={onAgain}><RotateCcw size={18} /> {shot.stars < 3 ? 'Catch more stars' : 'Again'}</button>
      <button className="btn go" data-autofocus onClick={onNext}>
        {isLast ? <><Map size={18} /> World map</> : <>Next <ArrowRight size={18} /></>}
      </button>
    </div>
  </Modal>
);

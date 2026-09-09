import React from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { Star, RotateCcw, Ghost, ChevronRight, ChevronLeft } from 'lucide-react';

export const LevelNavBar: React.FC = () => {
  const { state, dispatch } = useGame();
  const currentLvl = LEVELS.find((l) => l.id === state.currentLevelId) || LEVELS[0];
  const currentIndex = LEVELS.findIndex((l) => l.id === state.currentLevelId);
  const record = state.levelRecords[currentLvl.id];
  const currentAttempts = record?.currentAttempts || 0;
  const stars = record?.stars || 0;

  const handleSelectLevel = (id: string) => {
    if (state.isFiring) return;
    dispatch({ type: 'SET_LEVEL', levelId: id });
  };

  const handlePrevLevel = () => {
    if (state.isFiring || currentIndex <= 0) return;
    dispatch({ type: 'SET_LEVEL', levelId: LEVELS[currentIndex - 1].id });
  };

  const handleNextLevel = () => {
    if (state.isFiring || currentIndex >= LEVELS.length - 1) return;
    dispatch({ type: 'SET_LEVEL', levelId: LEVELS[currentIndex + 1].id });
  };

  const handleReset = () => {
    if (state.isFiring) return;
    dispatch({ type: 'RESET_LEVEL', levelId: currentLvl.id });
  };

  const handleClearGhosts = () => {
    dispatch({ type: 'CLEAR_GHOSTS', levelId: currentLvl.id });
  };

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: 10,
        padding: '8px 14px',
        border: '1px solid #B0C4DE',
        boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
      }}
    >
      {/* Left: Level Info & Arrows */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={handlePrevLevel}
          disabled={currentIndex <= 0 || state.isFiring}
          title="Previous Level"
          style={{
            border: '1px solid #B0C4DE',
            background: currentIndex <= 0 ? '#F0F4F8' : '#E3F2FD',
            color: currentIndex <= 0 ? '#A0B0C0' : '#1565C0',
            borderRadius: 6,
            padding: '3px 6px',
            cursor: currentIndex <= 0 || state.isFiring ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <ChevronLeft size={16} />
        </button>

        <div>
          <div style={{ fontSize: 11, color: '#1565C0', fontWeight: 800, letterSpacing: '0.04em' }}>
            {currentLvl.worldName || `WORLD ${currentLvl.world}`}
          </div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#1A3A5C', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>{currentLvl.name}</span>
            <span style={{ fontSize: 11, background: '#E3F2FD', color: '#0D47A1', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
              Par: {currentLvl.par}
            </span>
          </div>
        </div>

        <button
          onClick={handleNextLevel}
          disabled={currentIndex >= LEVELS.length - 1 || state.isFiring}
          title="Next Level"
          style={{
            border: '1px solid #B0C4DE',
            background: currentIndex >= LEVELS.length - 1 ? '#F0F4F8' : '#E3F2FD',
            color: currentIndex >= LEVELS.length - 1 ? '#A0B0C0' : '#1565C0',
            borderRadius: 6,
            padding: '3px 6px',
            cursor: currentIndex >= LEVELS.length - 1 || state.isFiring ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Center: Level Selector Pills */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        {LEVELS.map((lvl) => {
          const isCurrent = lvl.id === state.currentLevelId;
          const lvlRec = state.levelRecords[lvl.id];
          const isCompleted = lvlRec?.completed;
          const lvlStars = lvlRec?.stars || 0;

          return (
            <button
              key={lvl.id}
              onClick={() => handleSelectLevel(lvl.id)}
              disabled={state.isFiring}
              title={`${lvl.id}: ${lvl.name}${lvlStars > 0 ? ` (${lvlStars}★)` : ''}`}
              style={{
                border: isCurrent ? '2px solid #FF9800' : '1px solid #B0C4DE',
                background: isCurrent ? '#FF9800' : isCompleted ? '#E8F5E9' : '#F5F7FA',
                color: isCurrent ? '#FFFFFF' : isCompleted ? '#2E7D32' : '#334155',
                borderRadius: 6,
                padding: '3px 7px',
                fontSize: 11,
                fontWeight: isCurrent ? 800 : 700,
                cursor: state.isFiring ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                boxShadow: isCurrent ? '0 2px 4px rgba(255,152,0,0.3)' : 'none',
              }}
            >
              <span>{lvl.id.replace('w', '')}</span>
              {lvlStars > 0 && <span style={{ fontSize: 9, color: isCurrent ? '#FFF' : '#F57C00' }}>★</span>}
            </button>
          );
        })}
      </div>

      {/* Right: Stats and Quick Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 12, color: '#475569' }}>
          Shots: <strong style={{ color: '#0F172A' }}>{currentAttempts}</strong>
          {record?.bestAttempts !== null && record?.bestAttempts !== undefined && (
            <span style={{ color: '#166534', marginLeft: 4, fontWeight: 700 }}>
              (Best: {record.bestAttempts})
            </span>
          )}
        </div>

        {stars > 0 && (
          <div style={{ display: 'flex', color: '#F59E0B' }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Star
                key={i}
                size={13}
                fill={i < stars ? '#F59E0B' : 'none'}
                stroke="#D97706"
              />
            ))}
          </div>
        )}

        {record?.ghostTrails && record.ghostTrails.length > 0 && (
          <button
            onClick={handleClearGhosts}
            title="Clear Ghost Trails"
            style={{
              background: '#F1F5F9',
              border: '1px solid #CBD5E1',
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 11,
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Ghost size={11} /> Clear
          </button>
        )}

        {currentAttempts > 0 && (
          <button
            onClick={handleReset}
            title="Reset Attempt Counter"
            style={{
              background: '#F1F5F9',
              border: '1px solid #CBD5E1',
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 11,
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <RotateCcw size={11} /> Reset
          </button>
        )}
      </div>
    </div>
  );
};

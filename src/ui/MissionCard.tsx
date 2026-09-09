import React from 'react';
import { useGame } from '../game/store';
import { LEVELS } from '../levels';
import { Star, RotateCcw, Ghost } from 'lucide-react';

export const MissionCard: React.FC = () => {
  const { state, dispatch } = useGame();
  const currentLvl = LEVELS.find((l) => l.id === state.currentLevelId) || LEVELS[0];
  const record = state.levelRecords[currentLvl.id];
  const currentAttempts = record?.currentAttempts || 0;
  const stars = record?.stars || 0;

  const handleSelectLevel = (id: string) => {
    if (state.isFiring) return;
    dispatch({ type: 'SET_LEVEL', levelId: id });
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
        background: '#E4DFD3',
        borderRadius: 8,
        padding: '12px 14px',
        borderTop: '1px solid #F0ECE1',
        borderBottom: '1px solid #B7B1A2',
        borderLeft: '1px solid #CBC5B6',
        borderRight: '1px solid #CBC5B6',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Level Selector Pills */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#3A6A9A', marginBottom: 4, letterSpacing: '0.05em' }}>
          ADVENTURE PROGRESS
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {LEVELS.map((lvl, index) => {
            const isCurrent = lvl.id === state.currentLevelId;
            const lvlRec = state.levelRecords[lvl.id];
            const isCompleted = lvlRec?.completed;
            const lvlStars = lvlRec?.stars || 0;

            let bgColor = '#CFC9BA';
            let textColor = '#2A2A26';
            if (isCurrent) {
              bgColor = '#2A2E33';
              textColor = '#F4F1E8';
            } else if (isCompleted) {
              bgColor = '#6E966C';
              textColor = '#F4F1E8';
            }

            return (
              <button
                key={lvl.id}
                onClick={() => handleSelectLevel(lvl.id)}
                disabled={state.isFiring}
                title={`${lvl.worldName || `World ${lvl.world}`}: ${lvl.name} (${lvlStars} ★)`}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  border: isCurrent ? '2px solid #E8B84B' : '1px solid #9A948566',
                  background: bgColor,
                  color: textColor,
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: state.isFiring ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                {index + 1}
                {lvlStars > 0 && !isCurrent && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
                      color: '#FFD24D',
                      fontSize: 9,
                      lineHeight: 1,
                      textShadow: '0 0 2px rgba(0,0,0,0.8)',
                    }}
                  >
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* World Tag & Level Name */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#82652B', textTransform: 'uppercase' }}>
          {currentLvl.worldName || `World ${currentLvl.world}`} · Level {LEVELS.findIndex((l) => l.id === currentLvl.id) + 1}
        </div>
        <div style={{ fontSize: 16, fontWeight: 800, color: '#1A1D20', marginTop: 1 }}>
          {currentLvl.name}
        </div>
      </div>

      {/* Brief */}
      <div style={{ fontSize: 12.5, color: '#3B4148', lineHeight: 1.45 }}>
        {currentLvl.brief}
      </div>

      {/* Clear Structured Goals Card */}
      <div
        style={{
          background: '#FFFDF6',
          border: '2px solid #E5C96E',
          borderRadius: 8,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#1B5E20', letterSpacing: '0.04em' }}>
            🪂 SAFE LANDING TARGET
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#1B5E20', background: '#C8E6C9', padding: '1px 6px', borderRadius: 4 }}>
            Par: {currentLvl.par} drops
          </span>
        </div>

        {/* Physical Safe Landing Bar Objective */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#1E232A' }}>
          <span style={{ fontSize: 16 }}>{currentLvl.goal.targetArea.icon}</span>
          <span>
            <strong>Touchdown on Safe Landing Bar ({currentLvl.goal.targetArea.name}):</strong>{' '}
            <span style={{ background: '#C8E6C9', color: '#1B5E20', padding: '1px 6px', borderRadius: 4, fontWeight: 800 }}>
              x: {currentLvl.goal.targetArea.xMin} – {currentLvl.goal.targetArea.xMax}
            </span>
          </span>
        </div>

        {/* Parachute Drop Slot Restriction */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#333' }}>
          <span>🪂</span>
          <span>
            <strong>Parachute Drop Slot:</strong>{' '}
            <span style={{ background: '#E8F5E9', color: '#2E7D32', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
              {currentLvl.beam?.minImpact ?? -150} to {currentLvl.beam?.maxImpact ?? 150} pm
            </span>
          </span>
        </div>

        {/* Air Drag / Mud Toll Objective (if present) */}
        {currentLvl.goal.loss && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#1E232A' }}>
            <span>💧</span>
            <span>
              <strong>Air Drag Resistance:</strong>{' '}
              <span style={{ background: '#E0F2FE', color: '#0369A1', padding: '1px 6px', borderRadius: 4, fontWeight: 800 }}>
                {currentLvl.goal.loss.min} – {currentLvl.goal.loss.max} eV
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Shot Stats and Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 12,
          color: '#555C65',
          paddingTop: 2,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Shots taken: <strong>{currentAttempts}</strong></span>
          {record?.bestAttempts !== null && record?.bestAttempts !== undefined && (
            <span style={{ color: '#386336', fontWeight: 600 }}>
              (Best: {record.bestAttempts})
            </span>
          )}
          {stars > 0 && (
            <div style={{ display: 'flex', color: '#E8A41E' }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  fill={i < stars ? '#E8A41E' : 'none'}
                  stroke="#8C681C"
                />
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {record?.ghostTrails && record.ghostTrails.length > 0 && (
            <button
              onClick={handleClearGhosts}
              title="Clear Ghost Trails"
              style={{
                background: 'transparent',
                border: '1px solid #B0A997',
                borderRadius: 4,
                padding: '2px 6px',
                fontSize: 11,
                color: '#4B525B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <Ghost size={11} /> Clear Trails
            </button>
          )}
          {currentAttempts > 0 && (
            <button
              onClick={handleReset}
              title="Reset Attempt Counter"
              style={{
                background: 'transparent',
                border: '1px solid #B0A997',
                borderRadius: 4,
                padding: '2px 6px',
                fontSize: 11,
                color: '#4B525B',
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
    </div>
  );
};

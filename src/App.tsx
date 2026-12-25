import React from 'react';
import { useGame } from './game/store';
import { getLevelById } from './levels';
import { Header } from './ui/Header';
import { Play } from './pages/Play';
import { Sandbox } from './pages/Sandbox';
import { Tune } from './pages/Tune';

export const App: React.FC = () => {
  const { state } = useGame();

  return (
    <div className="app" data-world={getLevelById(state.currentLevelId)!.world} data-calm={state.settings.reducedMotion || undefined}>
      <Header />
      <main>
        {state.activePage === 'play' && <Play />}
        {state.activePage === 'sandbox' && <Sandbox />}
        {state.activePage === 'tune' && <Tune />}
      </main>
    </div>
  );
};

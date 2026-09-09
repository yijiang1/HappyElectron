import React from 'react';
import { useGame } from './game/store';
import { Header } from './ui/Header';
import { Play } from './pages/Play';
import { Sandbox } from './pages/Sandbox';
import { Tune } from './pages/Tune';

export const App: React.FC = () => {
  const { state } = useGame();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#C9C1B2' }}>
      <Header />
      <main style={{ padding: '10px 18px', maxWidth: 1280, margin: '0 auto', width: '100%' }}>
        {state.activePage === 'play' && <Play />}
        {state.activePage === 'sandbox' && <Sandbox />}
        {state.activePage === 'tune' && <Tune />}
      </main>
      <footer
        style={{
          marginTop: 'auto',
          padding: '14px 20px',
          textAlign: 'center',
          fontSize: 11.5,
          color: '#5B7FA6',
          borderTop: '1px solid #B8D4EC',
        }}
      >
        Cross Section · Deterministic Coulomb trajectories · Angular detector geometry
      </footer>
    </div>
  );
};

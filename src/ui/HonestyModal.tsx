import React from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

interface HonestyModalProps {
  onClose: () => void;
}

export const HonestyModal: React.FC<HonestyModalProps> = ({ onClose }) => {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(10, 30, 60, 0.75)',
        backdropFilter: 'blur(3px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#F0F8FF',
          borderRadius: 12,
          border: '2px solid #64B5F6',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          width: '100%',
          maxWidth: 680,
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            background: '#BBDEFB',
            borderBottom: '1px solid #90CAF9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0D47A1' }}>
              🔬 THE SCIENCE BEHIND HAPPY ELECTRON
            </div>
            <div style={{ fontSize: 12, color: '#1565C0' }}>
              What is genuine physics vs what is cartoonified for fun
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#0D47A1',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1, fontSize: 13, lineHeight: 1.6, color: '#1A3A5C' }}>
          <div style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <CheckCircle size={18} color="#2E7D32" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: '#0D47A1' }}>Live Numerical Simulation (Not Scripted Animation)</strong>
              <div>Every trajectory is calculated in real time using symplectic leapfrog integration of the Coulomb electrostatic field F = (Z·e²)/(4πε₀·r²). No paths are faked!</div>
            </div>
          </div>

          <div style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <CheckCircle size={18} color="#2E7D32" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: '#0D47A1' }}>Rutherford Scattering: θ ∝ Z / (E · b)</strong>
              <div>Curvature grows with atomic number Z (how grumpy the proton is!), and shrinks with higher launch power E and wider aim offset b. Pure elastic scattering conserves all energy.</div>
            </div>
          </div>

          <div style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <CheckCircle size={18} color="#2E7D32" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: '#0D47A1' }}>Bethe-like Inelastic Energy Loss</strong>
              <div>The blue haze represents atomic electron shells. Passing through it drains energy at rate dE/dx ∝ ρ(r)/v². Faster electrons lose less energy per unit distance.</div>
            </div>
          </div>

          <div style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <CheckCircle size={18} color="#2E7D32" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: '#0D47A1' }}>Angular Detector Geometry</strong>
              <div>The electron stops at the flat landing strip. A hit requires its landing point to be inside the highlighted target, plus any energy-loss requirement.</div>
            </div>
          </div>

          <div style={{ padding: '10px 12px', background: '#FFF8E1', borderRadius: 8, border: '1px solid #FFE082', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertCircle size={18} color="#F57F17" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 12.5, color: '#795548' }}>
              <strong>Game Geometry:</strong> The flat surface is a game target. Electrons that leave the arena without reaching it count as misses.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { useGame } from '../game/store';
import { Download, X } from 'lucide-react';

interface ShotLogModalProps {
  onClose: () => void;
}

export const ShotLogModal: React.FC<ShotLogModalProps> = ({ onClose }) => {
  const { state } = useGame();

  // Aggregate logs from current level and other levels
  const currentLvlLogs = state.levelRecords[state.currentLevelId]?.shotLogs || [];

  const handleExportCSV = () => {
    // Gather all logs across all levels
    const allLogs = Object.entries(state.levelRecords).flatMap(([lvlId, rec]) =>
      rec.shotLogs.map((log) => ({ ...log, levelId: lvlId }))
    );

    if (allLogs.length === 0) {
      alert('No flights recorded yet. Launch some electrons first!');
      return;
    }

    const headers = [
      'FlightNumber',
      'LevelID',
      'Power_keV',
      'AimOffset_pm',
      'ScatterAngle_deg',
      'EnergyLoss_eV',
      'TargetZone',
      'Outcome',
      'HitTarget',
      'TimestampISO',
    ];

    const rows = allLogs.map((log) => [
      log.shotNumber,
      log.levelId,
      log.energyKeV,
      log.impactPm,
      log.exitAngleDeg !== null ? log.exitAngleDeg : 'N/A',
      log.lossEV,
      log.band,
      log.outcome,
      log.hit ? 'TRUE' : 'FALSE',
      new Date(log.timestamp).toISOString(),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `happy_electron_flight_log_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
          maxWidth: 780,
          maxHeight: '80vh',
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
              ⚡ FLIGHT LOG & DATA RECORDER
            </div>
            <div style={{ fontSize: 12, color: '#1565C0' }}>
              Recorded parameters & scattering outcomes for: {state.currentLevelId}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={handleExportCSV}
              style={{
                background: '#1565C0',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 5,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Download size={13} /> Export CSV
            </button>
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
        </div>

        {/* Modal Body / Table */}
        <div style={{ padding: 16, overflowY: 'auto', flex: 1 }}>
          {currentLvlLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#5B7FA6', fontSize: 13 }}>
              No flights logged for this level yet. Launch some Happy Electrons!
            </div>
          ) : (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 12.5,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              <thead>
                <tr style={{ background: '#C8DDF0', textAlign: 'left', borderBottom: '2px solid #90CAF9' }}>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>#</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Power (keV)</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Aim Offset (pm)</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Scatter θ (°)</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Energy Loss (eV)</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Zone</th>
                  <th style={{ padding: '6px 8px', color: '#0D47A1' }}>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {currentLvlLogs.map((log, idx) => (
                  <tr
                    key={log.id || idx}
                    style={{
                      borderBottom: '1px solid #D0E4F5',
                      background: log.hit ? '#E8F8F0' : idx % 2 === 0 ? '#FFFFFF' : '#F0F8FF',
                    }}
                  >
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: '#1A3A5C' }}>{log.shotNumber}</td>
                    <td style={{ padding: '6px 8px', color: '#1A3A5C' }}>{log.energyKeV}</td>
                    <td style={{ padding: '6px 8px', color: '#1A3A5C' }}>
                      {log.impactPm > 0 ? `+${log.impactPm}` : log.impactPm}
                    </td>
                    <td style={{ padding: '6px 8px', color: '#1A3A5C' }}>
                      {log.exitAngleDeg !== null ? `${log.exitAngleDeg}°` : '—'}
                    </td>
                    <td style={{ padding: '6px 8px', color: '#1A3A5C' }}>{log.lossEV}</td>
                    <td style={{ padding: '6px 8px', fontWeight: 600, color: '#1A3A5C' }}>{log.band}</td>
                    <td style={{ padding: '6px 8px' }}>
                      {log.hit ? (
                        <span style={{ color: '#2E7D32', fontWeight: 700 }}>✓ HIT</span>
                      ) : log.outcome === 'absorbed' ? (
                        <span style={{ color: '#C62828', fontWeight: 700 }}>SPLAT</span>
                      ) : (
                        <span style={{ color: '#78909C' }}>MISS</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

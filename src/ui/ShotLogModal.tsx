import React from 'react';
import { Download } from 'lucide-react';
import { CENTER_X } from '../engine/constants';
import { useGame } from '../game/store';
import { ShotLogEntry } from '../game/types';
import { getLevelById } from '../levels';
import { Modal } from './Modal';

interface ShotLogModalProps {
  onClose: () => void;
}

const COLUMNS: [string, (log: ShotLogEntry) => string | number][] = [
  ['FlightNumber', (log) => log.shotNumber],
  ['LevelID', (log) => log.levelId],
  ['Power_keV', (log) => log.energyKeV],
  ['AimOffset_pm', (log) => log.impactPm],
  ['LandingX', (log) => log.landingX ?? 'N/A'],
  ['EnergyLoss_eV', (log) => log.lossEV],
  ['TargetZone', (log) => log.band],
  ['Outcome', (log) => log.outcome],
  ['HitTarget', (log) => (log.hit ? 'TRUE' : 'FALSE')],
  ['TimestampISO', (log) => new Date(log.timestamp).toISOString()],
];

function verdict(log: ShotLogEntry): string {
  if (log.hit) return '✓ Landed';
  if (log.outcome === 'absorbed') return 'Stuck in mud';
  if (log.outcome === 'blocked') return 'Hit rock';
  return 'Missed';
}

export const ShotLogModal: React.FC<ShotLogModalProps> = ({ onClose }) => {
  const { state } = useGame();
  const logs = state.levelRecords[state.currentLevelId]?.shotLogs ?? [];
  const allLogs = Object.values(state.levelRecords).flatMap((record) => record.shotLogs);

  const exportCSV = () => {
    const rows = [COLUMNS.map(([name]) => name), ...allLogs.map((log) => COLUMNS.map(([, read]) => read(log)))];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `happy_electron_flight_log_${Date.now()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Modal title={`Flight log: ${getLevelById(state.currentLevelId)!.name}`} className="log" onClose={onClose}
      actions={<button className="btn" onClick={exportCSV} disabled={!allLogs.length}><Download size={18} /> Export all (CSV)</button>}>
      {logs.length === 0 ? <p>No flights here yet. Drop an electron and it shows up in this list.</p> : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Shot</th><th>Power</th><th>Drop spot</th><th>Landed at</th><th>Mud</th><th>Result</th></tr>
            </thead>
            <tbody>
              {logs.slice().reverse().map((log) => (
                <tr key={log.id} data-hit={log.hit || undefined}>
                  <td>{log.shotNumber}</td>
                  <td>{log.energyKeV} keV</td>
                  <td>{log.impactPm} pm</td>
                  <td>{log.landingX === null ? '–' : `${Math.round(log.landingX - CENTER_X)} pm`}</td>
                  <td>{log.lossEV} eV</td>
                  <td>{verdict(log)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};

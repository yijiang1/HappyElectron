import React from 'react';
import { Modal } from './Modal';

interface HonestyModalProps {
  onClose: () => void;
}

export const HonestyModal: React.FC<HonestyModalProps> = ({ onClose }) => (
  <Modal title="The science" className="science" onClose={onClose}>
    <h3>What’s real</h3>
    <dl>
      <dt>Every flight is simulated</dt>
      <dd>Nothing is scripted. The path is worked out step by step from the electric (Coulomb) force, which grows with charge and fades with the square of the distance.</dd>
      <dt>Closer, slower and stronger all bend more</dt>
      <dd>For a gentle pass the turn follows Rutherford’s rule: angle ∝ Z / (E · b). Z is the charge, E is your power and b is how far away you pass.</dd>
      <dt>Bouncers follow the same law</dt>
      <dd>A negative ion pushes exactly as hard as an equal positive one pulls. Only the sign changes.</dd>
      <dt>Mud is an electron cloud</dt>
      <dd>Crossing it costs energy, and fast electrons pay less per step. Darker mud is denser. Microscopes measure this toll to tell materials apart.</dd>
      <dt>Rocks are apertures</dt>
      <dd>Electron microscopes use plates with holes to let only some paths through.</dd>
    </dl>
    <h3>What’s made up</h3>
    <ul>
      <li>The parachute, the faces and gravity. “Down” is just the way the beam points.</li>
      <li>The big swerves. In a real microscope most electrons turn by less than one degree.</li>
      <li>Sizes. A real nucleus would be far too small to see at this scale.</li>
      <li>Mud only counts the energy you lose. It doesn’t slow you down, and the 60 eV limit is a game rule.</li>
      <li>The flat world. Real electrons scatter in three dimensions.</li>
    </ul>
  </Modal>
);

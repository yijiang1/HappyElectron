import React, { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  className?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** A native modal dialog, which brings its own focus trap, Escape key and inert background. */
export const Modal: React.FC<ModalProps> = ({ title, onClose, className = '', actions, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  // Layout effect, so closing happens while the dialog is still in the page and focus returns to its opener.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className={`modal ${className}`} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-body">
        <header className="modal-head">
          <h2>{title}</h2>
          {actions}
          <button className="btn icon" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
};

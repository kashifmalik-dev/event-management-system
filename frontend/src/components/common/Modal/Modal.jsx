import { useEffect } from 'react';
import { X } from 'lucide-react';
import './Modal.css';

export default function Modal({ isOpen, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className={`modal-sheet relative w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#141311]/20 bg-[#EFECE6]">
          <div>
            <h2 className="text-xl font-bold text-[#141311] font-display tracking-tight">{title}</h2>
            {subtitle && (
              <p className="font-mono text-[11px] text-[#4A4741] mt-1 tracking-wide">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="modal-close-btn shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

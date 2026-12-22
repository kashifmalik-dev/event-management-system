import Modal from '../Modal/Modal';
import './ConfirmDialog.css';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  tone = 'danger',
  loading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      {tone === 'danger' && (
        <div className="confirm-warning-strip">Verification Required</div>
      )}
      <p className="text-sm text-[#4A4741] leading-relaxed">{message}</p>
      <div className="mt-6 pt-4 border-t border-[#141311]/12 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="ev-btn-ghost px-4 py-2.5 disabled:opacity-50"
        >
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`${tone === 'danger' ? 'confirm-btn-danger' : 'ev-btn-primary'} px-4 py-2.5 disabled:opacity-60`}
        >
          {loading ? 'Processing...' : confirmText}
        </button>
      </div>
    </Modal>
  );
}

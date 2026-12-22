import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, LoaderCircle, X } from 'lucide-react';
import { cn } from '../lib/format';

export type NotifyType = 'success' | 'error';
export type Notify = (type: NotifyType, message: string) => void;
export type Commit = (updater: (draft: import('../types').AppState) => import('../types').AppState, message: string) => Promise<boolean>;

export interface AdminTabProps {
  state: import('../types').AppState;
  token: string;
  commit: Commit;
  saving: boolean;
  notify: Notify;
  onNavigate?: (tab: AdminTabId) => void;
}

export type AdminTabId =
  | 'ringkasan'
  | 'keuangan'
  | 'taalim'
  | 'khutbah'
  | 'pengumuman'
  | 'media'
  | 'identitas'
  | 'jadwal'
  | 'keamanan';

export function AdminPageHead({
  title,
  desc,
  action,
}: {
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-page-head">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action && <div className="admin-page-head__action">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={cn('modal', `modal--${size}`)} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Hapus',
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onCancel} disabled={busy}>Batal</button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={busy}>
            {busy && <LoaderCircle size={16} className="spin" />} {confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-body">
        <span className="confirm-body__icon"><AlertTriangle size={24} /></span>
        <p>{message}</p>
      </div>
    </Modal>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn('field', error && 'has-error', className)}>
      <span className="field__label">
        {label} {required && <em>*</em>}
      </span>
      {children}
      {hint && !error && <small className="field__hint">{hint}</small>}
      {error && <small className="field__error">{error}</small>}
    </label>
  );
}

export function SavingOverlay({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="saving-pill" role="status">
      <LoaderCircle size={15} className="spin" /> Menyimpan…
    </div>
  );
}

import { useEffect, useRef, type ReactNode } from "react";

type DialogProps = { label: string; onClose: () => void; children: ReactNode };

export default function Dialog({ label, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-md animate-in rounded-3xl border-2 border-line bg-white duration-200 fade-in zoom-in-95 backdrop:bg-ink/50"
    >
      <div className="p-6 sm:p-8">{children}</div>
    </dialog>
  );
}

type ConfirmProps = { title: string; children: ReactNode; action: string; pending: boolean; onConfirm: () => void; onClose: () => void };

export function ConfirmDialog({ title, children, action, pending, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog label={title} onClose={onClose}>
      <h2 className="mb-3 text-2xl wrap-anywhere">{title}</h2>
      <p className="mb-8 text-lg wrap-anywhere text-soft">{children}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" autoFocus onClick={onClose} className="btn-quiet px-3">Cancel</button>
        <button type="button" disabled={pending} onClick={onConfirm} className="btn-danger px-3">{action}</button>
      </div>
    </Dialog>
  );
}

"use client";

import { useEffect } from "react";

type ConfirmDeleteModalProps = {
  open: boolean;
  title?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDeleteModal({
  open,
  title,
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, busy]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm delete"
    >
      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        className="absolute inset-0 cursor-default bg-black/60"
        aria-label="Close"
      />

      <div className="relative w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl">
        <p className="text-sm font-medium text-white">
          Are you sure you want to delete{title ? ` “${title}”` : ""}?
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 hover:border-zinc-500 disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-2 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-60"
          >
            {busy ? "Deleting..." : "Yes"}
          </button>
        </div>
      </div>
    </div>
  );
}

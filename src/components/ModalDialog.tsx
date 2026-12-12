import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Native <dialog> modal following Modern Web Guidance (Apple Sheet aesthetic):
 * - Uses showModal() (no redundant role="dialog" or aria-modal)
 * - Uses closedby="any" with pointerdown/pointerup outside fallback
 * - Uses overscroll-behavior: contain on dialog:modal & ::backdrop
 */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="w-full"
    >
      <div className="flex items-start justify-between gap-4 border-b border-black/[0.07] bg-[#FBFBFD] px-6 py-4">
        <div>
          <h1 id={titleId} className="text-[17px] font-semibold tracking-tight text-[#1D1D1F]">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-[13px] text-[#6E6E73]">{subtitle}</p>}
        </div>
        <form method="dialog">
          <button
            type="submit"
            value="close"
            autoFocus
            aria-label="Fechar janela"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition hover:bg-black/[0.11] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      </div>
      <div className="overflow-y-auto bg-white p-6">{children}</div>
    </dialog>
  );
};

import type { ReactNode } from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

import { useIsDesktop } from "~/lib/hooks";
import { CloseButton, cx } from "./primitives";

/**
 * A bottom sheet on phones, within thumb reach; a centered dialog on desktop.
 * Without `dim` the page above stays visible and usable.
 */
export function Sheet({
  open,
  onClose,
  dim = true,
  children,
  className,
  label,
}: {
  open: boolean;
  onClose: () => void;
  dim?: boolean;
  children: ReactNode;
  className?: string;
  label: string;
}) {
  const desktop = useIsDesktop();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <>
      {(dim || desktop) && (
        <div
          className="fixed inset-0 z-40 bg-[rgba(17,32,38,.42)]"
          onClick={onClose}
        />
      )}
      <div
        role="dialog"
        aria-label={label}
        className={cx(
          "bg-app fixed z-50 flex flex-col",
          desktop
            ? "top-1/2 left-1/2 max-h-[85vh] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-[22px] p-5 shadow-2xl"
            : "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[26px] px-4 pt-2 pb-[max(26px,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,.15)]",
          className,
        )}
      >
        {!desktop && (
          <div className="mx-auto mb-3 h-[5px] w-[38px] flex-none rounded-full bg-[#C9D1D3]" />
        )}
        {children}
      </div>
    </>,
    document.body,
  );
}

export function SheetHead({
  title,
  sub,
  onClose,
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="mb-1 flex flex-none items-center justify-between gap-3">
      <div>
        <div className="display text-2xl leading-tight font-bold">{title}</div>
        {sub && <div className="text-muted text-sm">{sub}</div>}
      </div>
      <CloseButton onClick={onClose} />
    </div>
  );
}

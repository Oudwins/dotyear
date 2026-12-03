import type { ReactNode } from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

import { useIsDesktop } from "~/lib/hooks";
import { CloseButton, cx } from "./primitives";

/**
 * A bottom sheet on phones, within thumb reach; a centered dialog on desktop.
 * Without `dim` the page above stays visible and usable. `hidden` keeps it
 * mounted (and its state) but out of the way, e.g. while dragging over days.
 */
export function Sheet({
  open,
  onClose,
  dim = true,
  hidden,
  children,
  className,
  label,
}: {
  open: boolean;
  onClose: () => void;
  dim?: boolean;
  hidden?: boolean;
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
  const panel = (
    <div
      role="dialog"
      aria-label={label}
      className={cx(
        "bg-app sheet-in pointer-events-auto flex flex-col overscroll-contain",
        desktop
          ? "max-h-[85vh] w-[440px] rounded-[22px] p-5 shadow-2xl"
          : "fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] rounded-t-[26px] px-4 pt-2 pb-[max(26px,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,.15)]",
        className,
      )}
    >
      {!desktop && (
        <div className="mx-auto mb-3 h-[5px] w-[38px] flex-none rounded-full bg-[#C9D1D3]" />
      )}
      {children}
    </div>
  );
  return createPortal(
    <div hidden={hidden}>
      {(dim || desktop) && (
        <div
          className="dim-in fixed inset-0 z-40 bg-[rgba(17,32,38,.42)]"
          onClick={onClose}
        />
      )}
      {desktop ? (
        // Centered by layout, so the slide-in animation owns the transform.
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
          {panel}
        </div>
      ) : (
        panel
      )}
    </div>,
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

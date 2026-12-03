import type { ReactNode } from "react";
import { useState } from "react";

import type { Tri } from "@dotyear/core";
import { flagEmoji, SWATCHES } from "@dotyear/core";

import { CloseIcon } from "./icons";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function Flag({ code, size = 16 }: { code: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block flex-none leading-none"
      style={{ fontFamily: "var(--font-flag)", fontSize: size }}
    >
      {flagEmoji(code)}
    </span>
  );
}

/** A habit's dot: filled for "do", a ring for "avoid". */
export function Dot({
  color,
  ring,
  size = 10,
}: {
  color: string;
  ring?: boolean;
  size?: number;
}) {
  return (
    <span
      className="inline-block flex-none rounded-full"
      style={{
        width: size,
        height: size,
        background: ring ? "transparent" : color,
        boxShadow: ring
          ? `inset 0 0 0 ${size > 9 ? 2 : 1.5}px ${color}`
          : undefined,
      }}
    />
  );
}

/** Checkbox showing ticked, unticked or mixed. */
export function TriBox({ state, color }: { state: Tri; color: string }) {
  return (
    <span
      className="grid size-6 flex-none place-items-center rounded-[7px] border-2"
      style={{
        borderColor: state === "off" ? "var(--checkbox)" : color,
        background: state === "on" ? color : "#fff",
      }}
    >
      {state === "on" && (
        <span className="mb-0.5 h-[11px] w-1.5 rotate-45 border-r-[2.5px] border-b-[2.5px] border-white" />
      )}
      {state === "mixed" && (
        <span
          className="h-[2.5px] w-2.5 rounded"
          style={{ background: color }}
        />
      )}
    </span>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cx(
        "relative h-[31px] w-[51px] flex-none rounded-full transition-colors",
        on ? "bg-accent" : "bg-[#D4DBDD]",
      )}
    >
      <span
        className="absolute top-0.5 left-0.5 size-[27px] rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none"
        style={{ transform: on ? "translateX(20px)" : undefined }}
      />
    </button>
  );
}

export function Seg<T extends string>({
  options,
  value,
  onChange,
  className,
  small,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  small?: boolean;
}) {
  return (
    <div
      role="tablist"
      className={cx("bg-segment grid rounded-[11px] p-[3px]", className)}
      style={{
        gridTemplateColumns: `repeat(${options.length}, ${small ? "auto" : "1fr"})`,
      }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-[9px] text-center",
            small ? "px-3 py-[5px] text-[13px]" : "px-1 py-2 text-sm",
            o.value === value
              ? "text-ink bg-white font-bold shadow-[0_1px_3px_rgba(0,0,0,.08)]"
              : "text-muted",
          )}
        >
          {/* The bold copy reserves the selected width, so tabs never shift. */}
          <span className="grid">
            <span className="col-start-1 row-start-1">{o.label}</span>
            <span
              aria-hidden
              className="invisible col-start-1 row-start-1 h-0 font-bold"
            >
              {o.label}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 9999,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  // What's typed, so the field can be cleared and retyped; settled on blur.
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="border-line flex items-center overflow-hidden rounded-[10px] border">
      <button
        type="button"
        aria-label={`Fewer ${label}`}
        className="text-accent grid h-8 w-9 place-items-center text-lg"
        onClick={() => onChange(clamp(value - 1))}
      >
        −
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        value={text ?? value}
        onChange={(e) => {
          const t = e.target.value.replace(/\D/g, "");
          setText(t);
          const n = Number(t);
          if (t && n >= min && n <= max) onChange(n);
        }}
        onBlur={() => {
          const n = Number(text);
          if (text && n > 0) onChange(clamp(n));
          setText(null);
        }}
        className="display border-line h-8 w-14 rounded-md border-x bg-transparent text-center text-lg font-bold"
      />
      <button
        type="button"
        aria-label={`More ${label}`}
        className="text-accent grid h-8 w-9 place-items-center text-lg"
        onClick={() => onChange(clamp(value + 1))}
      >
        +
      </button>
    </div>
  );
}

export function Swatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-2.5 pt-1 pb-3.5"
      role="radiogroup"
      aria-label="Color"
    >
      {SWATCHES.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c.toLowerCase() === value.toLowerCase()}
          aria-label={c}
          onClick={() => onChange(c)}
          className="size-[34px] rounded-full"
          style={{
            background: c,
            boxShadow:
              c.toLowerCase() === value.toLowerCase()
                ? `0 0 0 3px var(--app), 0 0 0 5px ${c}`
                : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** Grouped rows on a white card, like iOS settings. */
export function Field({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("bg-surface rounded-[14px] px-3.5 py-1", className)}>
      {children}
    </div>
  );
}

export function FieldRow({
  label,
  children,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="border-line flex min-h-[50px] items-center justify-between gap-3 border-b last:border-b-0">
      <label htmlFor={htmlFor} className="text-muted text-sm">
        {label}
      </label>
      {children}
    </div>
  );
}

export function Chevron() {
  return (
    <span className="border-chevron size-2 flex-none rotate-45 border-t-2 border-r-2" />
  );
}

export function SectionTitle({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "display mt-[22px] mb-2.5 flex items-baseline justify-between text-lg font-semibold tracking-normal",
        className,
      )}
    >
      <span>{children}</span>
      {action}
    </div>
  );
}

export function LinkButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-body text-accent text-sm font-normal tracking-normal"
    >
      {children}
    </button>
  );
}

export function Button({
  children,
  onClick,
  kind = "primary",
  className,
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "secondary" | "danger";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "flex w-full items-center justify-center gap-2 rounded-[14px] p-3.5 text-base font-bold disabled:opacity-50",
        kind === "primary" && "bg-accent text-white",
        kind === "secondary" && "border-line bg-surface text-ink border",
        kind === "danger" && "border-line bg-surface text-warn border",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClick}
      className="bg-segment text-muted grid size-8 flex-none place-items-center rounded-full"
    >
      <CloseIcon className="size-3.5" />
    </button>
  );
}

export function Chip({ goal, small }: { goal: boolean; small?: boolean }) {
  return (
    <span
      className={cx(
        "rounded-full font-bold whitespace-nowrap",
        small
          ? "ml-2 px-[7px] py-0.5 align-[2px] text-[11px]"
          : "px-[9px] py-[3px] text-xs",
        goal ? "bg-goal-soft text-goal-ink" : "bg-accent-soft text-accent",
      )}
    >
      {goal ? "Goal" : "Limit"}
    </span>
  );
}

/** Progress bar; `forecast` adds a striped stretch after the used part. */
export function Bar({
  value,
  max,
  color,
  forecast,
  goal,
  thin,
}: {
  value: number;
  max: number;
  color: string;
  forecast?: number;
  goal?: boolean;
  thin?: boolean;
}) {
  const pct = (n: number) =>
    `${Math.max(0, Math.min(100, (n / Math.max(1, max)) * 100))}%`;
  return (
    <div
      className={cx(
        "bg-track relative overflow-hidden rounded-full",
        thin ? "my-[5px] h-[7px]" : "my-2 h-2.5",
      )}
    >
      <i
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ width: pct(value), background: color }}
      />
      {forecast !== undefined && forecast > value && (
        <i
          className="absolute inset-y-0 rounded-r-full"
          style={{
            left: pct(value),
            width: `calc(${pct(forecast)} - ${pct(value)})`,
            background: `repeating-linear-gradient(-45deg, ${color} 0 3px, color-mix(in srgb, ${color} 35%, white) 3px 6px)`,
          }}
        />
      )}
      {goal && (
        <i className="bg-ink absolute inset-y-0 right-0 w-[3px] rounded-sm" />
      )}
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="bg-surface rounded-[18px] px-5 py-6 text-center">
      <div className="display text-lg font-bold">{title}</div>
      {children && (
        <p className="text-muted mx-auto mt-1 max-w-[34ch] text-sm">
          {children}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";

import {
  dateParts,
  habitShortCount,
  snapshotViews,
  SWATCHES,
} from "@dotyear/core";

import { useIsDesktop, useSnapshot, useSync, useToday } from "~/lib/hooks";
import { SideCountry } from "./cards";
import {
  AddIcon,
  CalendarIcon,
  ChevronLeft,
  HomeIcon,
  PlusIcon,
  SettingsIcon,
} from "./icons";
import { Button, cx, Dot } from "./primitives";
import { AddSheet } from "./sheets";

/** Phone: content above a tab bar. Desktop: a sidebar and the page. */
export function Shell({ children }: { children: ReactNode }) {
  const desktop = useIsDesktop();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [adding, setAdding] = useState(false);
  const editing = path.endsWith("/edit") || path.endsWith("/new");
  const { ready, error } = useSnapshot();

  // Draw nothing until the stored data is loaded (a few ms), rather than
  // empty lists that then fill in.
  if (!ready) return <div className="bg-app h-dvh" />;
  if (error)
    return (
      <div className="bg-app grid h-dvh place-items-center p-6 text-center">
        <div>
          <p className="display text-xl font-bold">
            Can't open your data in this browser
          </p>
          <p className="text-muted mt-1 text-sm">
            {error}. Private windows and full storage can block it; try a normal
            window.
          </p>
        </div>
      </div>
    );

  if (desktop)
    return (
      <div className="bg-app grid h-dvh grid-cols-[268px_1fr]">
        <Sidebar onAdd={() => setAdding(true)} />
        <div className="flex min-h-0 min-w-0 flex-col">{children}</div>
        <AddSheet open={adding} onClose={() => setAdding(false)} />
      </div>
    );

  return (
    <div className="bg-app mx-auto flex h-dvh max-w-[560px] flex-col">
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {!editing && <TabBar path={path} onAdd={() => setAdding(true)} />}
      <AddSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function TabBar({ path, onAdd }: { path: string; onAdd: () => void }) {
  const { status } = useSync();
  const tab =
    "flex w-[76px] flex-col items-center gap-[3px] text-[11.5px] text-muted";
  const on = "font-bold text-accent";
  const homeOn =
    path === "/" || path.startsWith("/habits") || path.startsWith("/countries");
  return (
    <nav
      className="border-line flex h-[76px] flex-none justify-around border-t bg-white/95 px-[18px] pt-2 pb-[env(safe-area-inset-bottom)]"
      aria-label="Main"
    >
      <Link to="/" className={cx(tab, homeOn && on)}>
        <HomeIcon className="size-[25px]" />
        Home
      </Link>
      <Link
        to="/calendar"
        className={cx(tab, path.startsWith("/calendar") && on)}
      >
        <CalendarIcon className="size-[25px]" />
        Calendar
      </Link>
      <button type="button" onClick={onAdd} className={tab}>
        <AddIcon className="size-[25px]" />
        Add
      </button>
      <Link
        to="/settings"
        className={cx(tab, path.startsWith("/settings") && on, "relative")}
      >
        <SettingsIcon className="size-[25px]" />
        Settings
        {status.state === "error" && (
          <span
            className="bg-warn absolute top-0 right-5 size-2 rounded-full"
            aria-label="Sync problem"
          />
        )}
      </Link>
    </nav>
  );
}

function Sidebar({ onAdd }: { onAdd: () => void }) {
  const snap = useSnapshot();
  const today = useToday();
  const { status } = useSync();
  const views = snapshotViews(snap, today);
  const habits = [...views.habits.values()];
  const countries = [...views.countries.values()];
  const brand = [...snap.habits.map((h) => h.color), ...SWATCHES].slice(0, 4);
  const nav =
    "flex items-center gap-2.5 rounded-[10px] p-2 text-[14.5px] font-semibold text-muted hover:bg-white/60 [&.active]:bg-white [&.active]:text-ink";
  const head =
    "display mx-1.5 mt-4 mb-1.5 flex justify-between text-sm font-semibold tracking-normal text-muted";
  return (
    <aside className="no-scrollbar border-line bg-side flex flex-col gap-1.5 overflow-y-auto border-r px-[18px] py-[22px]">
      <div className="display mb-3.5 flex items-center gap-[9px] text-[21px] font-[750]">
        <i
          className="size-[22px] rounded-[7px]"
          style={{
            background: `conic-gradient(${brand[0]} 0 25%, ${brand[1]} 0 50%, ${brand[2]} 0 75%, ${brand[3]} 0)`,
          }}
        />
        Dotyear
      </div>
      <Button onClick={onAdd} className="p-[11px]">
        <PlusIcon className="size-4" />
        Add habit or country
      </Button>
      <div className="mt-2.5">
        <Link to="/" className={nav} activeOptions={{ exact: true }}>
          <HomeIcon className="size-[18px]" />
          Home
        </Link>
        <Link to="/calendar" className={nav}>
          <CalendarIcon className="size-[18px]" />
          Calendar
        </Link>
      </div>
      <h3 className={head}>
        Habits
        <Link to="/habits/new" className="font-body text-accent font-normal">
          Add
        </Link>
      </h3>
      {habits.map((v) => (
        <Link
          key={v.habit.id}
          to="/habits/$id"
          params={{ id: v.habit.id }}
          className="flex items-center gap-2.5 rounded-[10px] p-2 text-[14.5px] hover:bg-white/60 [&.active]:bg-white"
        >
          <Dot color={v.habit.color} ring={v.habit.kind === "avoid"} />
          <span className="flex-1 truncate">{v.habit.name}</span>
          <span
            className={cx(
              "tabular text-[13px]",
              v.stats.due ? "text-warn font-bold" : "text-muted",
            )}
          >
            {habitShortCount(v.habit, v.stats)}
          </span>
        </Link>
      ))}
      {habits.length === 0 && (
        <p className="text-faint px-2 text-[13px]">None yet</p>
      )}
      <h3 className={head}>
        Countries
        <Link to="/countries/new" className="font-body text-accent font-normal">
          Add
        </Link>
      </h3>
      {countries.map((v) => (
        <SideCountry
          key={v.country.code}
          view={v}
          year={dateParts(today).year}
        />
      ))}
      {countries.length === 0 && (
        <p className="text-faint px-2 text-[13px]">None yet</p>
      )}
      <div className="mt-auto pt-4">
        <Link to="/settings" className={nav}>
          <SettingsIcon className="size-[18px]" />
          <span className="flex-1">Settings</span>
          {status.state !== "off" && (
            <span
              className={cx(
                "size-2 rounded-full",
                status.state === "error"
                  ? "bg-warn"
                  : status.state === "synced"
                    ? "bg-[#1E9466]"
                    : "bg-faint",
              )}
              aria-label={`Sync ${status.state}`}
            />
          )}
        </Link>
      </div>
    </aside>
  );
}

/** A page: scrolls on its own, with an optional dock pinned above the tab bar. */
export function Screen({
  children,
  dock,
  narrow,
  className,
}: {
  children: ReactNode;
  dock?: ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div
          className={cx(
            "px-4 pt-3 pb-[18px] lg:px-[30px] lg:pt-[22px]",
            narrow && "lg:mx-auto lg:max-w-[680px]",
            className,
          )}
        >
          {children}
        </div>
      </div>
      {dock && (
        <div className="border-line bg-app flex-none border-t px-4 py-2 lg:hidden">
          {dock}
        </div>
      )}
    </div>
  );
}

/** Back link and an action, like the phone frames' top row. */
export function NavRow({
  back,
  action,
}: {
  back?: string;
  action?: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="flex h-11 items-center justify-between">
      {back ? (
        <button
          type="button"
          onClick={() => router.history.back()}
          className="text-accent flex items-center gap-0.5 text-base"
        >
          <ChevronLeft className="size-5" />
          {back}
        </button>
      ) : (
        <span />
      )}
      {action}
    </div>
  );
}

/** Cancel / title / Save row for edit screens. */
export function EditRow({
  title,
  onCancel,
  onSave,
  saveLabel = "Save",
  canSave = true,
}: {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
  canSave?: boolean;
}) {
  return (
    <div className="flex h-11 items-center justify-between">
      <button
        type="button"
        onClick={onCancel}
        className="text-accent text-base"
      >
        Cancel
      </button>
      <b>{title}</b>
      <button
        type="button"
        onClick={onSave}
        disabled={!canSave}
        className="text-accent text-base font-bold disabled:opacity-40"
      >
        {saveLabel}
      </button>
    </div>
  );
}

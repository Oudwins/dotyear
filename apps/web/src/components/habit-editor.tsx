import { useMemo, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";

import type { Habit } from "@dotyear/core";
import {
  dateParts,
  habitKindCopy,
  habitView,
  newId,
  nextSwatch,
} from "@dotyear/core";

import { useIsDesktop, useSnapshot, useToday } from "~/lib/hooks";
import { getStore } from "~/lib/store";
import { HabitCard } from "./cards";
import {
  Button,
  cx,
  Field,
  FieldRow,
  SectionTitle,
  Swatches,
  Toggle,
} from "./primitives";
import { EditRow, Screen } from "./shell";

const REMIND = [null, 3, 7, 14, 30, 60, 90];

/** Name, kind and color. Every label in the app comes from the name and the kind. */
export function HabitEditor({ id }: { id?: string }) {
  const snap = useSnapshot();
  if (!snap.ready) return <Screen>{null}</Screen>;
  return (
    <HabitForm
      key={id ?? "new"}
      existing={id ? snap.habitsById.get(id) : undefined}
    />
  );
}

function HabitForm({ existing }: { existing?: Habit }) {
  const snap = useSnapshot();
  const desktop = useIsDesktop();
  const today = useToday();
  const router = useRouter();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Habit>(
    () =>
      existing ?? {
        id: newId(),
        name: "",
        kind: "do",
        color: nextSwatch(
          [...snap.habits, ...snap.countries].map((x) => x.color),
        ),
        remindAfter: null,
        showOnHome: true,
        createdAt: today,
      },
  );
  const set = (patch: Partial<Habit>) => setDraft((d) => ({ ...d, ...patch }));
  const preview = useMemo(
    () =>
      habitView(
        { ...draft, name: draft.name || "New habit" },
        snap.days.values(),
        today,
      ),
    [draft, snap.days, today],
  );
  const back = () => router.history.back();
  const canSave = draft.name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    await getStore().saveHabit({ ...draft, name: draft.name.trim() });
    if (existing) back();
    else
      void navigate({
        to: "/habits/$id",
        params: { id: draft.id },
        replace: true,
      });
  };

  const remove = async () => {
    if (!existing) return;
    const n = preview.dates.length;
    if (
      !window.confirm(
        `Remove ${existing.name}${n ? ` and its ${n} logged ${n === 1 ? "day" : "days"}` : ""}? This can't be undone.`,
      )
    )
      return;
    await getStore().removeHabit(existing.id);
    void navigate({ to: "/", replace: true });
  };

  return (
    <Screen narrow>
      <EditRow
        title={existing ? "Edit habit" : "New habit"}
        onCancel={back}
        onSave={save}
        saveLabel={existing ? "Save" : "Add"}
        canSave={canSave}
      />
      <Field className="mt-3">
        <FieldRow label="Name" htmlFor="habit-name">
          <input
            id="habit-name"
            autoFocus={desktop && !existing}
            value={draft.name}
            placeholder="e.g. Gym, Called mom"
            onChange={(e) => set({ name: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && void save()}
            className="placeholder:text-faint min-w-0 flex-1 rounded-md bg-transparent text-right font-bold placeholder:font-normal"
          />
        </FieldRow>
      </Field>
      <SectionTitle>What kind of habit?</SectionTitle>
      {(["do", "avoid"] as const).map((kind) => {
        const copy = habitKindCopy(kind);
        const on = draft.kind === kind;
        return (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => set({ kind })}
            className={cx(
              "mb-2 flex w-full gap-3 rounded-[14px] border-[1.5px] px-3.5 py-3 text-left",
              on ? "border-accent bg-accent-wash" : "border-line bg-surface",
            )}
          >
            <span
              className={cx(
                "mt-0.5 size-5 flex-none rounded-full",
                on ? "border-accent border-[6px]" : "border-checkbox border-2",
              )}
            />
            <span>
              <b className="block">{copy.title}</b>
              <span className="text-muted text-[13px]">{copy.help}</span>
            </span>
          </button>
        );
      })}
      <SectionTitle>Color</SectionTitle>
      <Swatches value={draft.color} onChange={(color) => set({ color })} />
      <Field>
        {draft.kind === "do" && (
          <FieldRow label="Remind me" htmlFor="habit-remind">
            <select
              id="habit-remind"
              value={draft.remindAfter ?? ""}
              onChange={(e) =>
                set({
                  remindAfter: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="rounded-md bg-transparent text-right font-bold"
            >
              {REMIND.map((n) => (
                <option key={n ?? "off"} value={n ?? ""}>
                  {n === null ? "Off" : `After ${n} days without it`}
                </option>
              ))}
            </select>
          </FieldRow>
        )}
        <FieldRow label="Show on home">
          <Toggle
            label="Show on home"
            on={draft.showOnHome}
            onChange={(showOnHome) => set({ showOnHome })}
          />
        </FieldRow>
      </Field>
      {draft.kind === "do" && draft.remindAfter !== null && (
        <p className="text-muted px-1 pt-1.5 text-[13px]">
          Reminders show in the app: the habit turns red once it's due.
        </p>
      )}
      <SectionTitle>Preview</SectionTitle>
      <HabitCard
        view={preview}
        year={dateParts(today).year}
        today={today}
        link={false}
      />
      {existing && (
        <Button kind="danger" onClick={remove} className="mt-1.5">
          Remove {existing.name}
        </Button>
      )}
    </Screen>
  );
}

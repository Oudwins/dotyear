import { useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate, useRouter } from "@tanstack/react-router";

import type { Country, Rule } from "@dotyear/core";
import {
  countryName,
  countryView,
  makeRule,
  nextSwatch,
  presenceSummary,
  ruleSummary,
  ruleWording,
} from "@dotyear/core";

import { useSnapshot, useToday } from "~/lib/hooks";
import { getStore } from "~/lib/store";
import {
  Button,
  Chevron,
  cx,
  Flag,
  LinkButton,
  SectionTitle,
  Swatches,
} from "./primitives";
import { RuleEditor } from "./rule-editor";
import { EditRow, Screen } from "./shell";

/** A country's rules and color. Rules are edited in place and saved with the country. */
export function CountryEditor({ code }: { code: string }) {
  const snap = useSnapshot();
  if (!snap.ready) return <Screen>{null}</Screen>;
  return (
    <CountryForm
      key={code}
      code={code}
      existing={snap.countriesByCode.get(code)}
    />
  );
}

function CountryForm({ code, existing }: { code: string; existing?: Country }) {
  const snap = useSnapshot();
  const today = useToday();
  const router = useRouter();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Country>(
    () =>
      existing ?? {
        code,
        color: nextSwatch(
          [...snap.habits, ...snap.countries].map((x) => x.color),
        ),
        rules: [],
        createdAt: today,
      },
  );
  const [editing, setEditing] = useState<{ rule: Rule; isNew: boolean } | null>(
    null,
  );
  // Leaving with unsaved changes (Cancel, Back, a link) asks first.
  const [initial] = useState(draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const done = useRef(false);
  useBlocker({
    shouldBlockFn: () =>
      dirty &&
      !done.current &&
      !window.confirm("Discard your changes to this country?"),
    enableBeforeUnload: () => dirty && !done.current,
  });
  const view = useMemo(
    () => countryView(draft, snap.days.values(), today),
    [draft, snap.days, today],
  );

  const save = async () => {
    await getStore().saveCountry(draft);
    done.current = true;
    if (existing) router.history.back();
    else
      void navigate({
        to: "/countries/$code",
        params: { code },
        replace: true,
      });
  };

  const remove = async () => {
    const n = view.presence.dates.size;
    if (
      !window.confirm(
        `Remove ${countryName(code)}${n ? ` and its ${n} logged ${n === 1 ? "day" : "days"}` : ""}? This can't be undone.`,
      )
    )
      return;
    await getStore().removeCountry(code);
    done.current = true;
    void navigate({ to: "/", search: { tab: "countries" }, replace: true });
  };

  const putRule = (rule: Rule) => {
    setDraft((d) => ({
      ...d,
      rules: d.rules.some((r) => r.id === rule.id)
        ? d.rules.map((r) => (r.id === rule.id ? rule : r))
        : [...d.rules, rule],
    }));
    setEditing(null);
  };

  return (
    <Screen narrow>
      <EditRow
        title={existing ? "Edit country" : "New country"}
        onCancel={() => router.history.back()}
        onSave={save}
        saveLabel={existing ? "Save" : "Add"}
      />
      <div className="mt-3 mb-4 flex items-center gap-3.5">
        <Flag code={code} size={44} />
        <div>
          <div className="display text-[26px] leading-tight font-bold">
            {countryName(code)}
          </div>
          <div className="text-muted text-sm">
            {presenceSummary(view.presence, today)}
          </div>
        </div>
      </div>
      <SectionTitle
        className="mt-0"
        action={
          <LinkButton
            onClick={() =>
              setEditing({ rule: makeRule("tax", code), isNew: true })
            }
          >
            Add a rule
          </LinkButton>
        }
      >
        Rules
      </SectionTitle>
      {view.statuses.length > 0 ? (
        <div className="bg-surface overflow-hidden rounded-[18px]">
          {view.statuses.map((s) => {
            const w = ruleWording(s);
            const warn =
              s.state === "warn" || s.state === "over" || s.state === "behind";
            return (
              <button
                key={s.rule.id}
                type="button"
                onClick={() => setEditing({ rule: s.rule, isNew: false })}
                className="border-line flex w-full items-center gap-3 border-b px-3.5 py-[11px] text-left last:border-b-0"
              >
                <span className="flex-1">
                  <b className="block text-[15px]">{s.rule.name}</b>
                  <span className="text-muted text-[13px]">
                    {s.isLimit ? "" : "Goal, "}
                    {ruleSummary(s.rule)}
                  </span>
                </span>
                <span className="text-right leading-[1.2]">
                  <b className="display block text-base">
                    {s.used} / {s.target}
                  </b>
                  <span
                    className={cx(
                      "text-xs",
                      warn ? "text-warn font-bold" : "text-muted",
                    )}
                  >
                    {w.short}
                  </span>
                </span>
                <Chevron />
              </button>
            );
          })}
        </div>
      ) : (
        <p className="bg-surface text-muted rounded-[18px] px-4 py-3.5 text-sm">
          No rules yet. Add a limit to stay under, like tax residency, a visa or
          Schengen, or a goal to reach. Without rules, the country still counts
          your days.
        </p>
      )}
      <p className="text-muted px-1 pt-1.5 text-[13px]">
        Home shows the rule closest to its limit.
      </p>
      <SectionTitle>Color</SectionTitle>
      <Swatches
        value={draft.color}
        onChange={(color) => setDraft((d) => ({ ...d, color }))}
      />
      {existing && (
        <Button kind="danger" onClick={remove} className="mt-1.5">
          Remove {countryName(code)}
        </Button>
      )}
      {editing && (
        <RuleEditor
          initial={editing.rule}
          isNew={editing.isNew}
          country={code}
          today={today}
          onCancel={() => setEditing(null)}
          onSave={putRule}
          onRemove={
            editing.isNew
              ? undefined
              : () => {
                  setDraft((d) => ({
                    ...d,
                    rules: d.rules.filter((r) => r.id !== editing.rule.id),
                  }));
                  setEditing(null);
                }
          }
        />
      )}
    </Screen>
  );
}

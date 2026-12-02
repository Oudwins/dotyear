import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { syncDescription } from "@dotyear/core";

import {
  Button,
  cx,
  Field,
  FieldRow,
  SectionTitle,
  Toggle,
} from "~/components/primitives";
import { Screen } from "~/components/shell";
import { useSnapshot, useSync } from "~/lib/hooks";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  const { config, sync } = useSync();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    void sync.ready.then(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [sync]);
  // The form starts from the saved settings, so wait until they're loaded.
  if (!loaded) return <Screen narrow>{null}</Screen>;
  return <SettingsForm key={JSON.stringify(config)} />;
}

function SettingsForm() {
  const snap = useSnapshot();
  const { status, config, sync } = useSync();
  const [draft, setDraft] = useState(config);
  const [saving, setSaving] = useState(false);
  const dirty =
    draft.url !== config.url ||
    draft.username !== config.username ||
    draft.password !== config.password;
  const described = syncDescription(status, config);

  const apply = async (next: typeof draft) => {
    setSaving(true);
    try {
      await sync.setConfig(next);
    } finally {
      setSaving(false);
    }
  };

  const input =
    "min-w-0 flex-1 bg-transparent text-right font-bold outline-none placeholder:font-normal placeholder:text-faint";

  return (
    <Screen narrow>
      <h1 className="display mt-1 mb-1 text-[32px] font-bold">Settings</h1>
      <p className="text-muted text-sm">
        Your days are stored on this device. Turn on sync to share them with
        your other devices through your own CouchDB server.
      </p>

      <SectionTitle>Sync</SectionTitle>
      <Field>
        <FieldRow label="Sync with CouchDB">
          <Toggle
            label="Sync with CouchDB"
            on={config.enabled}
            onChange={(enabled) => {
              const next = { ...draft, enabled };
              setDraft(next);
              void apply(next);
            }}
          />
        </FieldRow>
        <FieldRow label="Database URL" htmlFor="sync-url">
          <input
            id="sync-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://host/dotyear"
            value={draft.url}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
            className={input}
          />
        </FieldRow>
        <FieldRow label="Username" htmlFor="sync-user">
          <input
            id="sync-user"
            autoComplete="username"
            value={draft.username}
            onChange={(e) => setDraft({ ...draft, username: e.target.value })}
            className={input}
          />
        </FieldRow>
        <FieldRow label="Password" htmlFor="sync-pass">
          <input
            id="sync-pass"
            type="password"
            autoComplete="current-password"
            value={draft.password}
            onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            className={input}
          />
        </FieldRow>
      </Field>
      <div
        className="bg-surface mt-3 flex items-start gap-3 rounded-[14px] px-3.5 py-3"
        role="status"
        aria-live="polite"
      >
        <span
          className={cx(
            "mt-1.5 size-2.5 flex-none rounded-full",
            status.state === "synced"
              ? "bg-[#1E9466]"
              : status.state === "error"
                ? "bg-warn"
                : status.state === "off"
                  ? "bg-checkbox"
                  : "bg-[#E39A0B]",
          )}
        />
        <div className="flex-1">
          <b className="block">{described.title}</b>
          <span
            className={cx(
              "text-[13px]",
              status.state === "error" ? "text-warn" : "text-muted",
            )}
          >
            {described.detail}
          </span>
        </div>
        {config.enabled && status.state === "error" && (
          <button
            type="button"
            onClick={() => void sync.retry()}
            className="text-accent text-sm"
          >
            Retry
          </button>
        )}
      </div>
      {dirty && (
        <Button
          className="mt-3"
          disabled={saving}
          onClick={() =>
            void apply({
              ...draft,
              enabled: draft.url.trim() ? true : draft.enabled,
            })
          }
        >
          {draft.url.trim() ? "Save and connect" : "Save"}
        </Button>
      )}
      <p className="text-muted px-1 pt-2 text-[13px]">
        Use the full database URL. The database is created if your user may
        create it. For the web app, CouchDB must allow this site's origin
        (CORS). The password stays on this device and is never synced.
      </p>

      <SectionTitle>On this device</SectionTitle>
      <Field>
        <FieldRow label="Days logged">
          <span className="tabular font-bold">{snap.days.size}</span>
        </FieldRow>
        <FieldRow label="Habits">
          <span className="tabular font-bold">{snap.habits.length}</span>
        </FieldRow>
        <FieldRow label="Countries">
          <span className="tabular font-bold">{snap.countries.length}</span>
        </FieldRow>
      </Field>
      <p className="text-muted px-1 pt-2 text-[13px]">
        Days are counted by the date on this device. Reminders and warnings show
        inside the app.
      </p>
    </Screen>
  );
}

import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { syncDescription } from "@dotyear/core";

import { Screen } from "~/components/screen";
import {
  Button,
  Field,
  FieldRow,
  SectionTitle,
  T,
  Toggle,
} from "~/components/ui";
import { useSnapshot, useSync, useSyncLoaded } from "~/lib/hooks";
import { c, font } from "~/lib/theme";

const input = {
  flex: 1,
  textAlign: "right",
  fontFamily: font.bodyBold,
  fontSize: 15,
  color: c.ink,
  paddingVertical: 8,
} as const;

export default function SettingsPage() {
  const loaded = useSyncLoaded();
  const { config } = useSync();
  // Start the form from the saved settings, never from the empty defaults.
  if (!loaded) return <Screen>{null}</Screen>;
  return (
    <SettingsForm key={`${config.url}|${config.username}|${config.password}`} />
  );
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
  const dot =
    status.state === "synced"
      ? "#1E9466"
      : status.state === "error"
        ? c.warn
        : status.state === "off"
          ? c.checkbox
          : "#E39A0B";

  const apply = async (next: typeof draft) => {
    setSaving(true);
    try {
      await sync.setConfig(next);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <T f="display" size={32} style={{ marginTop: 4 }}>
        Settings
      </T>
      <T size={14} color={c.muted}>
        Your days are stored on this device. Turn on sync to share them with
        your other devices through your own CouchDB server.
      </T>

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
        <FieldRow label="Database URL">
          <TextInput
            accessibilityLabel="Database URL"
            value={draft.url}
            onChangeText={(url) => setDraft({ ...draft, url })}
            placeholder="https://couch.example.com/dotyear"
            placeholderTextColor={c.faint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={input}
          />
        </FieldRow>
        <FieldRow label="Username">
          <TextInput
            accessibilityLabel="Username"
            value={draft.username}
            onChangeText={(username) => setDraft({ ...draft, username })}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            style={input}
          />
        </FieldRow>
        <FieldRow label="Password" last>
          <TextInput
            accessibilityLabel="Password"
            value={draft.password}
            onChangeText={(password) => setDraft({ ...draft, password })}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            style={input}
          />
        </FieldRow>
      </Field>
      <View
        accessibilityLiveRegion="polite"
        style={{
          marginTop: 12,
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 12,
          backgroundColor: c.surface,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 12,
        }}
      >
        <View
          style={{
            marginTop: 6,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: dot,
          }}
        />
        <View style={{ flex: 1 }}>
          <T f="bodyBold">{described.title}</T>
          <T size={13} color={status.state === "error" ? c.warn : c.muted}>
            {described.detail}
          </T>
        </View>
        {config.enabled && status.state === "error" ? (
          <Pressable onPress={() => void sync.retry()} hitSlop={8}>
            <T size={14} color={c.accent}>
              Retry
            </T>
          </Pressable>
        ) : null}
      </View>
      {dirty ? (
        <Button
          style={{ marginTop: 12 }}
          disabled={saving}
          onPress={() =>
            void apply({
              ...draft,
              enabled: draft.url.trim() ? true : draft.enabled,
            })
          }
        >
          {draft.url.trim() ? "Save and connect" : "Save"}
        </Button>
      ) : null}
      <T
        size={13}
        color={c.muted}
        style={{ paddingHorizontal: 4, paddingTop: 8 }}
      >
        Use the full database URL. The database is created if your user may
        create it. The password stays on this device and is never synced.
      </T>

      <SectionTitle>On this device</SectionTitle>
      <Field>
        <FieldRow label="Days logged">
          <T f="bodyBold">{snap.days.size}</T>
        </FieldRow>
        <FieldRow label="Habits">
          <T f="bodyBold">{snap.habits.length}</T>
        </FieldRow>
        <FieldRow label="Countries" last>
          <T f="bodyBold">{snap.countries.length}</T>
        </FieldRow>
      </Field>
      <T
        size={13}
        color={c.muted}
        style={{ paddingHorizontal: 4, paddingTop: 8 }}
      >
        Days are counted by the date on this device. Reminders and warnings show
        inside the app.
      </T>
    </Screen>
  );
}

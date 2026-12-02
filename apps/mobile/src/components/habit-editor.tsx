import { useMemo, useState } from "react";
import { Alert, Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import type { Habit } from "@dotyear/core";
import {
  dateParts,
  habitKindCopy,
  habitView,
  newId,
  nextSwatch,
} from "@dotyear/core";

import { useSnapshot, useToday } from "~/lib/hooks";
import { store } from "~/lib/store";
import { c, font } from "~/lib/theme";
import { HabitCard } from "./cards";
import { EditRow, Screen } from "./screen";
import { OptionRow } from "./sheet";
import {
  Button,
  Field,
  FieldRow,
  SectionTitle,
  Swatches,
  T,
  Toggle,
} from "./ui";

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
  const today = useToday();
  const router = useRouter();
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
  const canSave = draft.name.trim().length > 0;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const save = async () => {
    if (!canSave) return;
    await store.saveHabit({ ...draft, name: draft.name.trim() });
    if (existing) back();
    else router.replace({ pathname: "/habits/[id]", params: { id: draft.id } });
  };

  const remove = () => {
    if (!existing) return;
    const n = preview.dates.length;
    Alert.alert(
      `Remove ${existing.name}?`,
      n
        ? `This also removes its ${n} logged ${n === 1 ? "day" : "days"}. It can't be undone.`
        : "This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            void store
              .removeHabit(existing.id)
              .then(() => router.dismissTo("/"));
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <EditRow
        title={existing ? "Edit habit" : "New habit"}
        onCancel={back}
        onSave={() => void save()}
        saveLabel={existing ? "Save" : "Add"}
        canSave={canSave}
      />
      <Field style={{ marginTop: 12 }}>
        <FieldRow label="Name" last>
          <TextInput
            accessibilityLabel="Name"
            autoFocus={!existing}
            value={draft.name}
            placeholder="e.g. Gym, Called mom"
            placeholderTextColor={c.faint}
            onChangeText={(name) => set({ name })}
            onSubmitEditing={() => void save()}
            style={{
              flex: 1,
              textAlign: "right",
              fontFamily: font.bodyBold,
              fontSize: 15,
              color: c.ink,
              paddingVertical: 8,
            }}
          />
        </FieldRow>
      </Field>
      <SectionTitle>What kind of habit?</SectionTitle>
      {(["do", "avoid"] as const).map((kind) => {
        const copy = habitKindCopy(kind);
        const on = draft.kind === kind;
        return (
          <Pressable
            key={kind}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => set({ kind })}
            style={{
              flexDirection: "row",
              gap: 12,
              marginBottom: 8,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: on ? c.accent : c.line,
              backgroundColor: on ? c.accentWash : c.surface,
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}
          >
            <View
              style={{
                marginTop: 2,
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: on ? 6 : 2,
                borderColor: on ? c.accent : c.checkbox,
              }}
            />
            <View style={{ flex: 1 }}>
              <T f="bodyBold">{copy.title}</T>
              <T size={13} color={c.muted}>
                {copy.help}
              </T>
            </View>
          </Pressable>
        );
      })}
      <SectionTitle>Color</SectionTitle>
      <Swatches value={draft.color} onChange={(color) => set({ color })} />
      <Field>
        {draft.kind === "do" ? (
          <OptionRow
            label="Remind me"
            value={draft.remindAfter}
            options={REMIND.map((n) => ({
              value: n,
              label: n === null ? "Off" : `After ${n} days without it`,
            }))}
            onChange={(remindAfter) => set({ remindAfter })}
          />
        ) : null}
        <FieldRow label="Show on home" last>
          <Toggle
            label="Show on home"
            on={draft.showOnHome}
            onChange={(showOnHome) => set({ showOnHome })}
          />
        </FieldRow>
      </Field>
      {draft.kind === "do" && draft.remindAfter !== null ? (
        <T
          size={13}
          color={c.muted}
          style={{ paddingHorizontal: 4, paddingTop: 6 }}
        >
          Reminders show in the app: the habit turns red once it's due.
        </T>
      ) : null}
      <SectionTitle>Preview</SectionTitle>
      <HabitCard
        view={preview}
        year={dateParts(today).year}
        today={today}
        link={false}
      />
      {existing ? (
        <Button kind="danger" onPress={remove} style={{ marginTop: 6 }}>
          Remove {existing.name}
        </Button>
      ) : null}
    </Screen>
  );
}

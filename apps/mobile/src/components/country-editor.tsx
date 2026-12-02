import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useNavigation, useRouter } from "expo-router";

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
import { store } from "~/lib/store";
import { c } from "~/lib/theme";
import { RuleEditor } from "./rule-editor";
import { EditRow, Screen } from "./screen";
import {
  Button,
  Chevron,
  Flag,
  LinkText,
  SectionTitle,
  Swatches,
  T,
} from "./ui";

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
  const [initial] = useState<Country>(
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
  const [draft, setDraft] = useState(initial);
  const navigation = useNavigation();
  // Set when leaving on purpose (save or remove), so no discard question.
  const leaving = useRef(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  // Ask before Cancel, the back button or a swipe throws away changes.
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (!dirty || leaving.current) return;
        e.preventDefault();
        Alert.alert(
          "Discard changes?",
          "Your changes to this country aren't saved.",
          [
            { text: "Keep editing", style: "cancel" },
            {
              text: "Discard",
              style: "destructive",
              onPress: () => navigation.dispatch(e.data.action),
            },
          ],
        );
      }),
    [navigation, dirty],
  );
  const [editing, setEditing] = useState<{ rule: Rule; isNew: boolean } | null>(
    null,
  );
  const view = useMemo(
    () => countryView(draft, snap.days.values(), today),
    [draft, snap.days, today],
  );
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const save = async () => {
    leaving.current = true;
    await store.saveCountry(draft);
    if (existing) back();
    else router.replace({ pathname: "/countries/[code]", params: { code } });
  };

  const remove = () => {
    const n = view.presence.dates.size;
    Alert.alert(
      `Remove ${countryName(code)}?`,
      n
        ? `This also removes its ${n} logged ${n === 1 ? "day" : "days"}. It can't be undone.`
        : "This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            leaving.current = true;
            void store.removeCountry(code).then(() => router.dismissTo("/"));
          },
        },
      ],
    );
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
    <Screen>
      <EditRow
        title={existing ? "Edit country" : "New country"}
        onCancel={back}
        onSave={() => void save()}
        saveLabel={existing ? "Save" : "Add"}
      />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          marginTop: 12,
          marginBottom: 16,
        }}
      >
        <Flag code={code} size={42} />
        <View style={{ flex: 1 }}>
          <T f="display" size={26}>
            {countryName(code)}
          </T>
          <T size={14} color={c.muted}>
            {presenceSummary(view.presence, today)}
          </T>
        </View>
      </View>
      <SectionTitle
        style={{ marginTop: 0 }}
        action={
          <LinkText
            onPress={() =>
              setEditing({ rule: makeRule("tax", code), isNew: true })
            }
          >
            Add a rule
          </LinkText>
        }
      >
        Rules
      </SectionTitle>
      {view.statuses.length > 0 ? (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 18,
            overflow: "hidden",
          }}
        >
          {view.statuses.map((s, i) => {
            const w = ruleWording(s);
            const warn =
              s.state === "warn" || s.state === "over" || s.state === "behind";
            return (
              <Pressable
                key={s.rule.id}
                onPress={() => setEditing({ rule: s.rule, isNew: false })}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 11,
                  borderBottomWidth: i === view.statuses.length - 1 ? 0 : 1,
                  borderBottomColor: c.line,
                }}
              >
                <View style={{ flex: 1 }}>
                  <T f="bodyBold">{s.rule.name}</T>
                  <T size={13} color={c.muted}>
                    {s.isLimit ? "" : "Goal, "}
                    {ruleSummary(s.rule)}
                  </T>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <T f="display" size={16}>
                    {s.used} / {s.target}
                  </T>
                  <T
                    size={12}
                    f={warn ? "bodyBold" : "body"}
                    color={warn ? c.warn : c.muted}
                  >
                    {w.short}
                  </T>
                </View>
                <Chevron />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 18,
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        >
          <T size={14} color={c.muted}>
            No rules yet. Add a limit to stay under, like tax residency, a visa
            or Schengen, or a goal to reach. Without rules, the country still
            counts your days.
          </T>
        </View>
      )}
      <T
        size={13}
        color={c.muted}
        style={{ paddingHorizontal: 4, paddingTop: 6 }}
      >
        Home shows the rule closest to its limit.
      </T>
      <SectionTitle>Color</SectionTitle>
      <Swatches
        value={draft.color}
        onChange={(color) => setDraft((d) => ({ ...d, color }))}
      />
      {existing ? (
        <Button kind="danger" onPress={remove} style={{ marginTop: 6 }}>
          Remove {countryName(code)}
        </Button>
      ) : null}
      {editing ? (
        <RuleEditor
          initial={editing.rule}
          isNew={editing.isNew}
          country={code}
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
      ) : null}
    </Screen>
  );
}

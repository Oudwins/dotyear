import { useState } from "react";
import { Pressable, View } from "react-native";

import type { ISODate } from "@dotyear/core";
import { dateParts, monthCells, MONTHS, WEEKDAY_LETTERS } from "@dotyear/core";

import { c } from "~/lib/theme";
import { ChevronLeft, ChevronRight } from "./icons";
import { Sheet, SheetHead } from "./sheet";
import { Button, T } from "./ui";

/** Pick any date, for forecasts and the dates a rule is in force. */
export function DateSheet({
  open,
  onClose,
  title,
  value,
  min,
  onPick,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  value: ISODate;
  min?: ISODate;
  onPick: (date: ISODate) => void;
  onClear?: () => void;
}) {
  const start = dateParts(value);
  const [ym, setYm] = useState({ year: start.year, month: start.month });
  const shift = (d: number) => {
    const m = ym.month - 1 + d;
    setYm({
      year: ym.year + Math.floor(m / 12),
      month: (((m % 12) + 12) % 12) + 1,
    });
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <SheetHead title={title} onClose={onClose} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginVertical: 10,
        }}
      >
        <T f="display" size={20}>
          {MONTHS[ym.month - 1]} {ym.year}
        </T>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable
            accessibilityLabel="Previous month"
            onPress={() => shift(-1)}
            style={chev}
          >
            <ChevronLeft size={15} color={c.ink} />
          </Pressable>
          <Pressable
            accessibilityLabel="Next month"
            onPress={() => shift(1)}
            style={chev}
          >
            <ChevronRight size={15} color={c.ink} />
          </Pressable>
        </View>
      </View>
      <View
        style={{ backgroundColor: c.surface, borderRadius: 20, padding: 8 }}
      >
        <View style={{ flexDirection: "row", paddingBottom: 4 }}>
          {WEEKDAY_LETTERS.map((d, i) => (
            <T
              key={i}
              f="bodyBold"
              size={12}
              color={c.faint}
              style={{ flex: 1, textAlign: "center" }}
            >
              {d}
            </T>
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {monthCells(ym.year, ym.month).map(({ date, inMonth }) => {
            const disabled = (min !== undefined && date < min) || !inMonth;
            const on = date === value;
            return (
              <Pressable
                key={date}
                disabled={disabled}
                onPress={() => {
                  onPick(date);
                  onClose();
                }}
                style={{
                  width: `${100 / 7}%`,
                  height: 40,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: on ? c.accent : undefined,
                  }}
                >
                  <T
                    f={on ? "bodyBold" : "body"}
                    color={on ? "#fff" : disabled ? c.outDay : c.ink}
                  >
                    {inMonth ? dateParts(date).day : ""}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      {onClear ? (
        <Button
          kind="secondary"
          style={{ marginTop: 12 }}
          onPress={() => (onClear(), onClose())}
        >
          No date
        </Button>
      ) : null}
    </Sheet>
  );
}

const chev = {
  width: 32,
  height: 32,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: c.line,
  backgroundColor: c.surface,
  alignItems: "center",
  justifyContent: "center",
} as const;

import { useState } from "react";

import { searchCountries } from "@dotyear/core";

import { useIsDesktop } from "~/lib/hooks";
import { Button, Flag, TriBox } from "./primitives";
import { Sheet, SheetHead } from "./sheet";

/** Search the world's countries. Pick one, or several with `multi`. */
export function CountryPicker({
  open,
  onClose,
  title,
  exclude = [],
  multi,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  exclude?: string[];
  multi?: { selected: string[]; onDone: (codes: string[]) => void };
  onPick?: (code: string) => void;
}) {
  const desktop = useIsDesktop();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>(multi?.selected ?? []);
  const list = searchCountries(query).filter((c) => !exclude.includes(c.code));
  const close = () => {
    setQuery("");
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      label={title}
      className="h-[80dvh] lg:h-[70vh]"
    >
      <SheetHead title={title} onClose={close} />
      <input
        autoFocus={desktop}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search countries"
        aria-label="Search countries"
        className="border-line bg-surface focus:border-accent my-3 w-full flex-none rounded-[12px] border px-3.5 py-2.5 outline-none"
      />
      <div className="no-scrollbar bg-surface min-h-0 flex-1 overflow-y-auto rounded-[18px]">
        {list.map((c) => {
          const on = picked.includes(c.code);
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                if (multi)
                  setPicked(
                    on
                      ? picked.filter((p) => p !== c.code)
                      : [...picked, c.code],
                  );
                else {
                  onPick?.(c.code);
                  close();
                }
              }}
              className="border-line flex min-h-[46px] w-full items-center gap-3 border-b px-3.5 text-left last:border-b-0"
            >
              {multi && (
                <TriBox state={on ? "on" : "off"} color="var(--accent)" />
              )}
              <Flag code={c.code} size={18} />
              <span className="flex-1 font-semibold">{c.name}</span>
            </button>
          );
        })}
        {list.length === 0 && (
          <div className="text-muted p-4 text-sm">
            No country matches “{query}”.
          </div>
        )}
      </div>
      {multi && (
        <Button
          className="mt-3 flex-none"
          disabled={!picked.length}
          onClick={() => {
            multi.onDone(picked);
            close();
          }}
        >
          {picked.length === 1
            ? "Use 1 country"
            : `Use ${picked.length} countries`}
        </Button>
      )}
    </Sheet>
  );
}

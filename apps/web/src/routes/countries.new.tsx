import { useState } from "react";
import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";

import { searchCountries } from "@dotyear/core";

import { Flag } from "~/components/primitives";
import { Screen } from "~/components/shell";
import { useIsDesktop, useSnapshot } from "~/lib/hooks";

export const Route = createFileRoute("/countries/new")({
  component: NewCountry,
});

/** Pick a country to track, then set its rules. */
function NewCountry() {
  const snap = useSnapshot();
  const desktop = useIsDesktop();
  const router = useRouter();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const list = searchCountries(query);
  return (
    <Screen narrow>
      <div className="flex h-11 items-center justify-between">
        <button
          type="button"
          onClick={() => router.history.back()}
          className="text-accent text-base"
        >
          Cancel
        </button>
        <b>Add a country</b>
        <span className="w-12" />
      </div>
      <input
        autoFocus={desktop}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search countries"
        aria-label="Search countries"
        className="border-line bg-surface focus:border-accent my-3 w-full rounded-[12px] border px-3.5 py-2.5 outline-none"
      />
      <div className="bg-surface overflow-hidden rounded-[18px]">
        {list.map((c) => {
          const tracked = snap.countriesByCode.has(c.code);
          return (
            <button
              key={c.code}
              type="button"
              onClick={() =>
                tracked
                  ? void navigate({
                      to: "/countries/$code",
                      params: { code: c.code },
                    })
                  : void navigate({
                      to: "/countries/$code/edit",
                      params: { code: c.code },
                      replace: true,
                    })
              }
              className="border-line flex min-h-[46px] w-full items-center gap-3 border-b px-3.5 text-left last:border-b-0"
            >
              <Flag code={c.code} size={18} />
              <span className="flex-1 font-semibold">{c.name}</span>
              {tracked && (
                <span className="text-muted text-[12.5px]">Added</span>
              )}
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

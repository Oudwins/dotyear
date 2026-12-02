/// <reference types="vite/client" />
import type * as React from "react";
import { useEffect } from "react";
import displayFont from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2?url";
import bodyFont from "@fontsource-variable/onest/files/onest-latin-wght-normal.woff2?url";
import {
  ClientOnly,
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import flagFont from "country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url";

import { palette } from "@dotyear/core";

import { Shell } from "~/components/shell";
import appCss from "~/styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "theme-color", content: palette.app },
      { title: "Dotyear" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Fonts arrive with the page, so text doesn't reflow once they load.
      ...[displayFont, bodyFont].map((href) => ({
        rel: "preload",
        href,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
    ],
  }),
  component: RootComponent,
});

/** The palette from @dotyear/core as CSS variables. */
const paletteVars = Object.fromEntries(
  Object.entries(palette).map(([k, v]) => [`--${k}`, v]),
) as React.CSSProperties;

function RootComponent() {
  useEffect(() => {
    // Not every system draws flag emoji (Windows, some Linux), so always use
    // a bundled flag-only font. It loads only when a flag is on screen.
    const style = document.createElement("style");
    style.textContent = `@font-face { font-family: "Twemoji Country Flags"; unicode-range: U+1F1E6-1F1FF; src: url("${flagFont}") format("woff2"); font-display: swap; }`;
    document.head.appendChild(style);
  }, []);
  return (
    <html lang="en" style={paletteVars}>
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Data lives in this browser, so there is nothing to render ahead of time. */}
        <ClientOnly>
          <Shell>
            <Outlet />
          </Shell>
        </ClientOnly>
        <Scripts />
      </body>
    </html>
  );
}

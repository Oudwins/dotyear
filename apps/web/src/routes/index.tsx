import { createFileRoute } from "@tanstack/react-router";

import { dayOfYear } from "@dotyear/core";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const today = new Date();
  return (
    <main className="container flex h-screen flex-col items-center justify-center gap-2">
      <h1 className="text-5xl font-extrabold tracking-tight">Dotyear</h1>
      <p className="text-muted-foreground">
        Day {dayOfYear(today)} of {today.getFullYear()}
      </p>
    </main>
  );
}

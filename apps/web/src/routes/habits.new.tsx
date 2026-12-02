import { createFileRoute } from "@tanstack/react-router";

import { HabitEditor } from "~/components/habit-editor";

export const Route = createFileRoute("/habits/new")({
  component: () => <HabitEditor />,
});

import { createFileRoute } from "@tanstack/react-router";

import { HabitEditor } from "~/components/habit-editor";

export const Route = createFileRoute("/habits/$id/edit")({
  component: EditHabit,
});

function EditHabit() {
  const { id } = Route.useParams();
  return <HabitEditor id={id} />;
}

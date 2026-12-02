import { useLocalSearchParams } from "expo-router";

import { HabitEditor } from "~/components/habit-editor";

export default function EditHabit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HabitEditor id={id} />;
}

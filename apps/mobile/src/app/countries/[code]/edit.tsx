import { useLocalSearchParams } from "expo-router";

import { CountryEditor } from "~/components/country-editor";

export default function EditCountry() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <CountryEditor code={code} />;
}

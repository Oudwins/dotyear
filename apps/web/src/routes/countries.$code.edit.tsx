import { createFileRoute } from "@tanstack/react-router";

import { CountryEditor } from "~/components/country-editor";

export const Route = createFileRoute("/countries/$code/edit")({
  component: EditCountry,
});

function EditCountry() {
  const { code } = Route.useParams();
  return <CountryEditor code={code} />;
}

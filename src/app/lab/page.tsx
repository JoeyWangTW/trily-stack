// WP0 owns /lab; renderer agents fill it by implementing their renderers.
import { fixtures } from "@fixtures/index";
import { getPersonStackView } from "@/data";
import { LabClient } from "./LabClient";

export const metadata = { title: "Renderer lab" };

export default function LabPage() {
  const karpathy = getPersonStackView("karpathy");
  const cases = [
    ...fixtures.map((f) => ({ id: f.id, label: f.label, view: f.view })),
    ...(karpathy ? [{ id: "karpathy", label: "Person: Karpathy (with history)", view: karpathy }] : []),
  ];
  return (
    <main style={{ maxWidth: "none" }}>
      <LabClient cases={cases} />
    </main>
  );
}

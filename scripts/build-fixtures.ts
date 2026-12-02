// Regenerate fixtures/views/*.json from fixtures/docs/*.json. Run: pnpm fixtures
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { StackDocSchema } from "../src/core/schema";
import { viewOf } from "../src/data";

const root = join(import.meta.dirname, "..", "fixtures");
for (const file of readdirSync(join(root, "docs")).filter((f) => f.endsWith(".json"))) {
  const doc = StackDocSchema.parse(JSON.parse(readFileSync(join(root, "docs", file), "utf8")));
  writeFileSync(join(root, "views", file), JSON.stringify(viewOf(doc), null, 2) + "\n");
  console.log("wrote views/" + file);
}

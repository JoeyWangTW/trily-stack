// pnpm seed:validate — checks data/seed (schema, one is_current, evidence, URLs, tool domains).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { checkSeed } from "./checks";

const root = join(import.meta.dirname, "../../data/seed");
const readJson = (p: string): unknown => JSON.parse(readFileSync(join(root, p), "utf8"));

const docs: Record<string, unknown> = {};
for (const f of readdirSync(join(root, "people"))) if (f.endsWith(".json")) docs[f.slice(0, -5)] = readJson(`people/${f}`);
const index = readFileSync(join(root, "people/index.ts"), "utf8");
const registered = [...index.matchAll(/from "\.\/([^"]+)\.json"/g)].map((m) => m[1]!);

const issues = checkSeed({ slots: readJson("slots.json"), tools: readJson("tools.json"), people: readJson("people.json"), docs, registered });
if (issues.length) {
  for (const i of issues) console.error(`✗ ${i.path}: ${i.message}`);
  console.error(`\n${issues.length} issue(s)`);
  process.exit(1);
}
console.log(`✓ seed ok: ${Object.keys(docs).length} people`);

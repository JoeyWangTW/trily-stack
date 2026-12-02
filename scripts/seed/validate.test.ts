import { describe, expect, it } from "vitest";
import slots from "@seed/slots.json";
import tools from "@seed/tools.json";
import people from "@seed/people.json";
import { personStackDocs } from "@seed/people/index";
import { getPersonStackView, listPersonSlugs } from "@/data";
import { checkSeed, checkTools } from "./checks";

const docs = Object.fromEntries(personStackDocs.map((d) => [(d as { stack: { slug: string } }).stack.slug, d]));
const input = { slots, tools, people, docs, registered: Object.keys(docs) };

describe("seed data", () => {
  it("passes every seed check", () => {
    expect(checkSeed(input)).toEqual([]);
  });

  it("has all 8 people with a view", () => {
    const slugs = ["karpathy", "rileybrown", "alexfinn", "mckaywrigley", "garrytan", "gregisenberg", "levelsio", "theo"];
    expect(listPersonSlugs().sort()).toEqual(slugs.sort());
    for (const s of slugs) expect(getPersonStackView(s)!.slots.length).toBeGreaterThan(0);
  });

  it("catches broken evidence", () => {
    const bad = structuredClone(docs.theo) as { snapshots: { entries: { evidence: { url: string; stance: string }[] }[] }[] };
    bad.snapshots[0]!.entries[0]!.evidence[0]!.url = "https://x.com/theo/status/1";
    bad.snapshots[1]!.entries[0]!.evidence = [];
    const issues = checkSeed({ ...input, docs: { ...docs, theo: bad } }).map((i) => i.message);
    expect(issues.some((m) => m.includes("does not match post_id"))).toBe(true);
    expect(issues).toContain("non-empty entry without evidence");
  });

  it("flags duplicate tool domains", () => {
    const t = structuredClone(tools) as { tools: { homepage?: string | null }[] };
    t.tools[0]!.homepage = "https://www.example.com/a";
    t.tools[1]!.homepage = "https://example.com/b";
    expect(checkTools(t).map((i) => i.message)).toEqual([expect.stringContaining("duplicate tool domain example.com")]);
  });
});

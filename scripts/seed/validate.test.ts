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

  it("every person has a canonical x_handle and an X avatar URL in the view", () => {
    const p = (people as { people: { slug: string; handle: string; x_handle?: string }[] }).people;
    expect(p.find((x) => x.slug === "alexfinn")!.x_handle).toBe("AlexFinn");
    for (const person of p) {
      const owner = getPersonStackView(person.slug)!.owner;
      expect(owner.handle).toBe(person.x_handle);
      expect(owner.avatar_url).toBe(`https://unavatar.io/x/${person.x_handle}?fallback=false`);
    }
  });

  it("flags x_handle / avatar_url mismatches", () => {
    const bad = structuredClone(people) as { people: { x_handle?: string; avatar_url: string | null }[] };
    bad.people[0]!.x_handle = "someoneelse";
    bad.people[1]!.avatar_url = "https://example.com/a.png";
    const issues = checkSeed({ ...input, people: bad }).map((i) => i.message);
    expect(issues.some((m) => m.includes("x_handle someoneelse"))).toBe(true);
    expect(issues.some((m) => m.includes("avatar_url must be"))).toBe(true);
  });

  it("riley's dictation is the dot tool in voice-chat mode, and his diff pairs Wispr Flow -> dot", () => {
    const view = getPersonStackView("rileybrown")!;
    const parts = view.slots.find((s) => s.key === "dictation")!.rigs[0]!.parts;
    expect(parts.map((p) => p.label)).toEqual(["dot", "Voice chat", "Earbuds"]);
    expect(parts[0]!.tool!.id).toBe("dot");
    expect(view.changes_since_previous).toEqual({
      from: "2025-02-26",
      added: ["Claude Code"],
      removed: ["Cursor", "Windsurf"],
      replaced: [
        { from: "v0", to: "Codex" },
        { from: "Wispr Flow", to: "dot" },
      ],
    });
  });

  it("flags duplicate tool domains", () => {
    const t = structuredClone(tools) as { tools: { homepage?: string | null }[] };
    t.tools[0]!.homepage = "https://www.example.com/a";
    t.tools[1]!.homepage = "https://example.com/a/";
    expect(checkTools(t).map((i) => i.message)).toEqual([expect.stringContaining("duplicate tool domain example.com/a")]);
  });
});

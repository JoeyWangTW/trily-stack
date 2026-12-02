// WP-D: home page.
import Link from "next/link";
import { brand } from "@/config/brand";
import { PeopleGrid } from "@/components/people/PersonCard";
import { personSummaries, popularTools } from "@/components/people/personData";

const SLOTS = ["Coding agent", "Personal agent", "Dictation", "Memory"];

export default function Home() {
  const people = personSummaries();
  const tools = popularTools();
  return (
    <main>
      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 18, padding: "56px 0 40px" }}>
        <span style={{ padding: "5px 14px", borderRadius: 999, background: brand.colors.meme, fontSize: 13, fontWeight: 700 }}>
          Everyone in SF has a new stack. Again.
        </span>
        <h1 style={{ margin: 0, fontSize: "clamp(38px, 6vw, 68px)", lineHeight: 1.02, maxWidth: 900, letterSpacing: -1.5 }}>
          Your AI stack, on one card.
        </h1>
        <p style={{ margin: 0, fontSize: 19, color: "#444", maxWidth: 660, lineHeight: 1.5 }}>
          {`${brand.name} turns your coding agent, personal agent, dictation and memory setup into a card worth posting. Then see what the people you follow actually run, receipts and all, before your FOMO does it for you.`}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, marginTop: 8 }}>
          <Link className="btn" href="/build/" style={{ padding: "14px 26px", fontSize: 17 }}>{`${brand.ctaBuild} →`}</Link>
          <Link className="btn secondary" href="/u/" style={{ padding: "14px 26px", fontSize: 17 }}>See who uses what</Link>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 6 }}>
          {SLOTS.map((s) => (
            <span key={s} style={{ fontSize: 13, color: "#666", padding: "4px 12px", border: "1px solid #ddd", borderRadius: 999 }}>{s}</span>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 13 }}>No login. Takes about two minutes. Your stack lives in your browser and a share link.</span>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, margin: "8px 0 40px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Rising right now</h2>
          <span className="muted" style={{ fontSize: 13 }}>tools on the up, and how many stacks below use them</span>
        </div>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6 }}>
          {tools.map((t) => (
            <span key={t.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, padding: "7px 14px", borderRadius: 999, background: "#fff", border: "1px solid #e4e4dc", fontSize: 14 }}>
              <span style={{ color: "#11632f", fontWeight: 700 }}>↑</span>
              <span>{t.name}</span>
              {t.count > 0 && <span style={{ fontSize: 12, color: "#777" }}>{`× ${t.count}`}</span>}
            </span>
          ))}
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h2 style={{ margin: 0, fontSize: 26 }}>What are they running?</h2>
            <span className="muted" style={{ fontSize: 14 }}>Unofficial stacks compiled from public posts, tracked over time.</span>
          </div>
          <Link href="/u/" style={{ fontSize: 14 }}>All stacks →</Link>
        </div>
        <PeopleGrid people={people} />
      </section>

      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center", marginTop: 56 }}>
        <h2 style={{ margin: 0, fontSize: 26 }}>Your turn.</h2>
        <Link className="btn" href="/build/">{brand.ctaBuild}</Link>
      </section>
    </main>
  );
}

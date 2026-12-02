import Link from "next/link";
import { brand } from "@/config/brand";
import { PeopleGrid } from "@/components/people/PersonCard";
import { personSummaries } from "@/components/people/personData";

export const metadata = { title: "AI stacks", description: "Unofficial AI stacks compiled from public posts, with receipts." };

export default function PeopleIndex() {
  const people = personSummaries();
  return (
    <main>
      <h1 style={{ margin: "0 0 8px", fontSize: 36 }}>AI stacks, with receipts</h1>
      <p className="muted" style={{ margin: "0 0 28px", maxWidth: 640 }}>
        {`${people.length} builders' setups, compiled from their public posts and tracked over time. Unofficial: every tool links back to the post it came from.`}
      </p>
      <PeopleGrid people={people} />
      <p style={{ marginTop: 36 }}>
        <Link href="/build/" className="btn">{brand.ctaBuild}</Link>
      </p>
    </main>
  );
}

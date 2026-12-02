import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { PoweredByMark } from "@/components/brand/PoweredByMark";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${brand.name} — ${brand.tagline}`, template: `%s · ${brand.name}` },
  description: brand.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: "1px solid #eee" }}>
          <Link href="/" style={{ fontWeight: 800, fontSize: 20, textDecoration: "none" }}>{brand.name}</Link>
          <nav style={{ display: "flex", gap: 16, fontSize: 14 }}>
            <Link href="/build/">Build</Link>
            <Link href="/u/karpathy/">Examples</Link>
            <Link href="/lab/">Lab</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer"><PoweredByMark /></footer>
      </body>
    </html>
  );
}

// WP-B: no-login stack builder. Client-only (localStorage + URL); see src/components/builder.
import { brand } from "@/config/brand";
import { BuilderLoader } from "@/components/builder/Builder";

export const metadata = { title: brand.ctaBuild };

export default function BuildPage() {
  return (
    <main>
      <BuilderLoader />
    </main>
  );
}

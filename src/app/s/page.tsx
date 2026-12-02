// WP-B owns this route. Shared anonymous stack: /s/#d=<lz-string StackDoc>.
import { SharedStack } from "./SharedStack";

export const metadata = { title: "Shared stack" };

export default function SharePage() {
  return (
    <main>
      <SharedStack />
    </main>
  );
}

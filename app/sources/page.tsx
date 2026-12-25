import { Suspense } from "react";
import Shell from "../study/Shell";

export default function Page() {
  return (
    <Suspense fallback={<main className="loading">Opening US-SEER…</main>}>
      <Shell panel="sources" />
    </Suspense>
  );
}

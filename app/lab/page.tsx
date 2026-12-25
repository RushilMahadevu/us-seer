import { Suspense } from "react";
import Shell from "../study/Shell";

import { pageMetadata } from "../metadata";

export const metadata = pageMetadata("lab");

export default function Page() {
  return (
    <Suspense fallback={<main className="loading">Opening US-SEER…</main>}>
      <Shell panel="lab" />
    </Suspense>
  );
}

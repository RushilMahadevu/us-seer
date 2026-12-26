import { Suspense } from "react";
import { Opening } from "../study/Skeleton";
import Shell from "../study/Shell";

import { pageMetadata } from "../metadata";

export const metadata = pageMetadata("compare");

export default function Page() {
  return (
    <Suspense fallback={<Opening panel="compare" />}>
      <Shell panel="compare" />
    </Suspense>
  );
}

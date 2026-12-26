import { Suspense } from "react";
import { Opening } from "../study/Skeleton";
import Shell from "../study/Shell";

import { pageMetadata } from "../metadata";

export const metadata = pageMetadata("sources");

export default function Page() {
  return (
    <Suspense fallback={<Opening panel="sources" />}>
      <Shell panel="sources" />
    </Suspense>
  );
}

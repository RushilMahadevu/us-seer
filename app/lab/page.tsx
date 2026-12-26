import { Suspense } from "react";
import { Opening } from "../study/Skeleton";
import Shell from "../study/Shell";

import { pageMetadata } from "../metadata";

export const metadata = pageMetadata("lab");

export default function Page() {
  return (
    <Suspense fallback={<Opening panel="lab" />}>
      <Shell panel="lab" />
    </Suspense>
  );
}

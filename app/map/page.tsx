import { Suspense } from "react";
import { Opening } from "../study/Skeleton";
import Shell from "../study/Shell";

export default function Page() {
  return (
    <Suspense fallback={<Opening panel="map" />}>
      <Shell panel="map" />
    </Suspense>
  );
}

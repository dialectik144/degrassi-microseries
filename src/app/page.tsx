import React, { Suspense } from "react";
import { getAllFullSeries } from "@/lib/queries";
import { BlinkDramaApp } from "@/components/blinkdrama/BlinkDramaApp";

async function CatalogLoader() {
  const catalog = await getAllFullSeries();
  return <BlinkDramaApp initialCatalog={catalog} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[#0A0A0A] text-white">
          <div className="h-9 w-9 rounded-xl bg-[#F5C518] animate-pulse" />
          <p className="text-xs font-bold tracking-widest uppercase text-[#8E8E93]">
            LOADING BLINKDRAMA...
          </p>
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}

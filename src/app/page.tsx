import React, { Suspense } from "react";
import { getAllFullSeries } from "@/lib/queries";
import { VibeDramaApp } from "@/components/vibedrama/VibeDramaApp";

async function CatalogLoader() {
  const catalog = await getAllFullSeries();
  return <VibeDramaApp initialCatalog={catalog} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[#0B0A0F] text-[#F7F5F0]">
          <div className="h-9 w-9 rounded-lg bg-[#C8FF2E] animate-pulse" />
          <p className="text-xs font-bold tracking-widest uppercase text-[#9A96A6]">
            OPENING VIBEDRAMA...
          </p>
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}

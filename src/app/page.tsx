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
        <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[#07070B] text-white">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#FF3B6B] to-[#8B5CF6] animate-pulse" />
          <p className="text-xs font-bold tracking-widest uppercase text-[#9494A8]">
            LOADING VIBEDRAMA...
          </p>
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}

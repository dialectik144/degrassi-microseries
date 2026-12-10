import { PrismaClient } from "@prisma/client";
import { seedBlinkDramaCatalog } from "../src/services/narrative/catalog-seed";

async function main() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    console.log(
      "Skipping PostgreSQL seed: DATABASE_URL is not set to a postgresql:// connection string. Runtime will automatically use the built-in in-memory 9-series fallback catalog."
    );
    return;
  }

  const prisma = new PrismaClient();
  try {
    await seedBlinkDramaCatalog(prisma, false);
    const count = await prisma.series.count();
    const epCount = await prisma.episode.count();
    console.log(
      `Seeded PostgreSQL BlinkDrama catalog: ${count} complete series, ${epCount} playable episodes.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});

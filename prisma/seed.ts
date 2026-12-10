import { PrismaClient } from "@prisma/client";
import { seedBlinkDramaCatalog } from "../src/services/narrative/catalog-seed";

const prisma = new PrismaClient();

async function main() {
  await seedBlinkDramaCatalog(prisma, true);
  const count = await prisma.series.count();
  const epCount = await prisma.episode.count();
  console.log(
    `Seeded BlinkDrama catalog: ${count} complete series, ${epCount} playable episodes.`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

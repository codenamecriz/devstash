import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set. Check your .env file.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

async function testConnection() {
  const [result] = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
  console.log("✔ Connected:", result.version.split(",")[0]);
}

async function testCounts() {
  const [users, items, collections, itemTypes, tags] = await Promise.all([
    prisma.user.count(),
    prisma.item.count(),
    prisma.collection.count(),
    prisma.itemType.count(),
    prisma.tag.count(),
  ]);
  console.log("✔ Row counts:", { users, items, collections, itemTypes, tags });
}

async function testSystemTypes() {
  const types = await prisma.itemType.findMany({
    where: { isSystem: true, userId: null },
    select: { name: true },
    orderBy: { name: "asc" },
  });
  console.log(`✔ System item types (${types.length}):`, types.map((t) => t.name).join(", "));
}

async function testWriteAndCascade() {
  const snippetType = await prisma.itemType.findFirstOrThrow({
    where: { name: "snippet", userId: null },
  });

  const user = await prisma.user.create({
    data: {
      email: `test-db-${Date.now()}@example.com`,
      name: "DB Test User",
      items: {
        create: {
          title: "Test snippet",
          contentType: "TEXT",
          content: "console.log('hello');",
          itemTypeId: snippetType.id,
        },
      },
      collections: { create: { name: "Test collection" } },
    },
    include: { items: true, collections: true },
  });

  await prisma.itemCollection.create({
    data: { itemId: user.items[0].id, collectionId: user.collections[0].id },
  });
  console.log("✔ Created test user with item, collection and link");

  await prisma.user.delete({ where: { id: user.id } });

  const [items, collections, links] = await Promise.all([
    prisma.item.count({ where: { userId: user.id } }),
    prisma.collection.count({ where: { userId: user.id } }),
    prisma.itemCollection.count({ where: { itemId: user.items[0].id } }),
  ]);

  if (items + collections + links !== 0) {
    throw new Error("Cascade delete failed: related rows remain");
  }
  console.log("✔ Deleted test user; cascade removed related rows");
}

async function main() {
  console.log("Testing database...\n");
  await testConnection();
  await testCounts();
  await testSystemTypes();
  await testWriteAndCascade();
  console.log("\nAll database tests passed.");
}

main()
  .catch((e) => {
    console.error("\n✘ Database test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

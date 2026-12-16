import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { COLLECTIONS, DEMO_USER } from "../prisma/seed-data";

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

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function testDemoUser() {
  const user = await prisma.user.findUnique({ where: { email: DEMO_USER.email } });
  assert(user !== null, `Demo user ${DEMO_USER.email} not found. Run: npx prisma db seed`);
  assert(user.password !== null, "Demo user has no password");
  assert(await bcrypt.compare(DEMO_USER.password, user.password), "Demo password does not match hash");
  assert(user.emailVerified !== null, "Demo user email is not verified");
  assert(user.isPro === DEMO_USER.isPro, "Demo user isPro is wrong");

  console.log(`✔ Demo user: ${user.name} <${user.email}> (password ok, verified, isPro: ${user.isPro})`);
  return user.id;
}

async function testDemoCollections(userId: string) {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      items: { include: { item: { include: { itemType: { select: { name: true } } } } } },
    },
  });

  assert(
    collections.length === COLLECTIONS.length,
    `Expected ${COLLECTIONS.length} collections, found ${collections.length}`,
  );

  for (const expected of COLLECTIONS) {
    const actual = collections.find((c) => c.name === expected.name);
    assert(actual !== undefined, `Collection "${expected.name}" not found`);
    assert(actual.description === expected.description, `"${expected.name}" description mismatch`);

    const types = actual.items.map(({ item }) => item.itemType.name).sort();
    const expectedTypes = expected.items.map((item) => item.type).sort();
    assert(
      JSON.stringify(types) === JSON.stringify(expectedTypes),
      `"${expected.name}" items mismatch: expected [${expectedTypes}], found [${types}]`,
    );

    console.log(`✔ Collection "${actual.name}": ${types.length} items`);
    for (const { item } of actual.items) {
      console.log(`    - [${item.itemType.name}] ${item.title}`);
    }
  }
}

async function testDemoItems(userId: string) {
  const items = await prisma.item.findMany({ where: { userId } });
  const expectedCount = COLLECTIONS.reduce((sum, c) => sum + c.items.length, 0);
  assert(items.length === expectedCount, `Expected ${expectedCount} items, found ${items.length}`);

  for (const item of items) {
    if (item.contentType === "URL") {
      assert(!!item.url && URL.canParse(item.url), `"${item.title}" has an invalid url`);
    } else {
      assert(item.contentType === "TEXT" && !!item.content, `"${item.title}" has no content`);
    }
  }

  const links = items.filter((i) => i.contentType === "URL").length;
  console.log(`✔ Demo items: ${items.length} total (${items.length - links} text, ${links} links), all valid`);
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

  const demoUserId = await testDemoUser();
  await testDemoCollections(demoUserId);
  await testDemoItems(demoUserId);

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

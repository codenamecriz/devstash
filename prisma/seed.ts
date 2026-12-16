import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { COLLECTIONS, DEMO_USER, SYSTEM_ITEM_TYPES } from "./seed-data";

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function seedSystemItemTypes() {
  // Compound unique with a null userId can't be used in upsert, so check first
  const typeIds: Record<string, string> = {};

  for (const type of SYSTEM_ITEM_TYPES) {
    const existing = await prisma.itemType.findFirst({
      where: { name: type.name, userId: null },
    });

    const saved = existing
      ? await prisma.itemType.update({
          where: { id: existing.id },
          data: { icon: type.icon, color: type.color, isSystem: true },
        })
      : await prisma.itemType.create({ data: { ...type, isSystem: true } });

    typeIds[type.name] = saved.id;
  }

  console.log(`✔ ${SYSTEM_ITEM_TYPES.length} system item types`);
  return typeIds;
}

async function seedDemoUser() {
  const { password, ...profile } = DEMO_USER;
  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email: profile.email },
    update: { ...profile, password: hashedPassword },
    create: { ...profile, password: hashedPassword, emailVerified: new Date() },
  });

  console.log(`✔ Demo user ${user.email}`);
  return user.id;
}

async function seedCollections(userId: string, typeIds: Record<string, string>) {
  // Reset the demo user's sample data so the seed can be re-run
  await prisma.item.deleteMany({ where: { userId } });
  await prisma.collection.deleteMany({ where: { userId } });

  for (const collection of COLLECTIONS) {
    await prisma.collection.create({
      data: {
        name: collection.name,
        description: collection.description,
        isFavorite: collection.isFavorite ?? false,
        userId,
        items: {
          create: collection.items.map(({ type, ...item }) => ({
            item: {
              create: {
                ...item,
                contentType: type === "link" ? "URL" : "TEXT",
                userId,
                itemTypeId: typeIds[type],
              },
            },
          })),
        },
      },
    });

    console.log(`✔ Collection "${collection.name}" (${collection.items.length} items)`);
  }
}

async function main() {
  console.log("Seeding database...\n");

  const typeIds = await seedSystemItemTypes();
  const userId = await seedDemoUser();
  await seedCollections(userId, typeIds);

  console.log("\nSeeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

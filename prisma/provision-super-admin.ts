import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "../src/generated/prisma/client.ts";
import { hashPassword } from "../src/lib/password.ts";

const databaseUrl = process.env.DATABASE_URL;
const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD;

if (!databaseUrl) throw new Error("DATABASE_URL is required.");
if (!email || !password) {
  throw new Error("SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are required.");
}
if (password.length < 12) {
  throw new Error("SUPER_ADMIN_PASSWORD must be at least 12 characters.");
}
const superAdminEmail = email;
const superAdminPassword = password;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function provisionSuperAdmin() {
  const existing = await prisma.user.findUnique({
    include: { store: { select: { id: true } } },
    where: { email: superAdminEmail },
  });

  if (existing?.store) {
    throw new Error(
      "SUPER_ADMIN_EMAIL belongs to a store owner. Choose another email to preserve store data.",
    );
  }

  const passwordHash = await hashPassword(superAdminPassword);

  const user = existing
    ? await prisma.$transaction(async (tx) => {
        await tx.session.deleteMany({ where: { userId: existing.id } });
        return tx.user.update({
          data: {
            isActive: true,
            passwordHash,
            role: UserRole.SUPER_ADMIN,
          },
          where: { id: existing.id },
        });
      })
    : await prisma.user.create({
        data: {
          email: superAdminEmail,
          fullName: "مدیر کل",
          isActive: true,
          passwordHash,
          role: UserRole.SUPER_ADMIN,
        },
      });

  process.stdout.write(`Super admin is ready: ${user.email}\n`);
}

provisionSuperAdmin()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

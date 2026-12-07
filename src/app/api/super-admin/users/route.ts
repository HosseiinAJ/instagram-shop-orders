import { UserRole } from "@/generated/prisma/client";
import { getSuperAdminApiContext } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { createStoreOwner } from "@/lib/super-admin";

export async function GET(request: Request) {
  const auth = await getSuperAdminApiContext();
  if (!auth.user) return Response.json({ error: "Forbidden" }, { status: auth.status });
  const q = new URL(request.url).searchParams.get("q")?.trim();
  const users = await prisma.user.findMany({
    include: { store: true },
    omit: { passwordHash: true },
    orderBy: { createdAt: "desc" },
    where: {
      role: UserRole.STORE_OWNER,
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { store: { is: { name: { contains: q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
  });
  return Response.json({ data: users });
}

export async function POST(request: Request) {
  const auth = await getSuperAdminApiContext();
  if (!auth.user) return Response.json({ error: "Forbidden" }, { status: auth.status });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object")
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  const user = await createStoreOwner(auth.user.id, body as Parameters<typeof createStoreOwner>[1]);
  const safeUser = await prisma.user.findUniqueOrThrow({
    include: { store: true },
    omit: { passwordHash: true },
    where: { id: user.id },
  });
  return Response.json({ data: safeUser }, { status: 201 });
}

import { UserRole } from "@/generated/prisma/client";
import { getSuperAdminApiContext } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getSuperAdminApiContext();
  if (!auth.user) return Response.json({ error: "Forbidden" }, { status: auth.status });
  const { id } = await params;
  const user = await prisma.user.findFirst({
    include: { store: true },
    omit: { passwordHash: true },
    where: { id, role: UserRole.STORE_OWNER },
  });
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ data: user });
}

import { getStoreApiContext } from "@/lib/authorization";
import { getDashboardData } from "@/lib/dashboard";

export async function GET() {
  const auth = await getStoreApiContext();
  if (!auth.context) {
    return Response.json(
      {
        error: {
          message: "Authentication is required.",
        },
      },
      { status: auth.status },
    );
  }

  const dashboard = await getDashboardData(auth.context.storeId);

  return Response.json({
    data: dashboard,
  });
}

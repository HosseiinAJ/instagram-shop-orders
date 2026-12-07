import { getStoreLogoMimeType, readStoreLogo } from "@/lib/store-logo";

export const runtime = "nodejs";

type StoreLogoRouteContext = {
  params: Promise<{ filename: string }>;
};

export async function GET(_request: Request, { params }: StoreLogoRouteContext) {
  const { filename } = await params;
  const logo = await readStoreLogo(filename);

  if (!logo) {
    return new Response("Not found", {
      headers: { "Cache-Control": "no-store" },
      status: 404,
    });
  }

  return new Response(logo, {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": logo.byteLength.toString(),
      "Content-Type": getStoreLogoMimeType(filename),
      "X-Content-Type-Options": "nosniff",
    },
  });
}

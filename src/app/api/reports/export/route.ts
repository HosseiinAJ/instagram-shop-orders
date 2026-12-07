import { getStoreApiContext } from "@/lib/authorization";
import { buildReportExportWorkbook } from "@/lib/report-export";
import { ReportExportLimitExceededError } from "@/lib/report-export-policy";
import { getOrdersForReportExport, InvalidReportDateRangeError } from "@/lib/reports";

export const runtime = "nodejs";

type ExportSearchParams = {
  dateFrom?: string;
  dateTo?: string;
};

type ReportExportOrders = Awaited<ReturnType<typeof getOrdersForReportExport>>;

export async function GET(request: Request) {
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

  const searchParams = new URL(request.url).searchParams;
  const filters: ExportSearchParams = {
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined,
  };
  let orders: ReportExportOrders;

  try {
    orders = await getOrdersForReportExport(auth.context.storeId, filters);
  } catch (error) {
    if (error instanceof InvalidReportDateRangeError) {
      return Response.json(
        {
          error: {
            message: "تاریخ شروع نباید بعد از تاریخ پایان باشد.",
          },
        },
        { status: 400 },
      );
    }

    if (error instanceof ReportExportLimitExceededError) {
      return Response.json(
        {
          error: {
            message: `تعداد سفارش‌های خروجی بیشتر از حد مجاز ${new Intl.NumberFormat("fa-IR").format(error.limit)} مورد است. لطفاً بازه زمانی کوتاه‌تری انتخاب کنید.`,
          },
        },
        { status: 413 },
      );
    }

    throw error;
  }

  const workbook = buildReportExportWorkbook(orders);
  const buffer = await workbook.xlsx.writeBuffer();
  const filename = encodeURIComponent(`گزارش-سفارش‌ها-${formatFileDate(new Date())}.xlsx`);

  return new Response(buffer, {
    headers: {
      "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}

function formatFileDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

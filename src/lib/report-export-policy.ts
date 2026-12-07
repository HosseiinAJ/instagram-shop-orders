export const REPORT_EXPORT_MAX_ORDERS = 5000;

export class ReportExportLimitExceededError extends Error {
  readonly limit = REPORT_EXPORT_MAX_ORDERS;

  constructor() {
    super(`Report export cannot exceed ${REPORT_EXPORT_MAX_ORDERS} orders.`);
    this.name = "ReportExportLimitExceededError";
  }
}

export function assertReportExportSize(orderCount: number) {
  if (orderCount > REPORT_EXPORT_MAX_ORDERS) {
    throw new ReportExportLimitExceededError();
  }
}

import type { Worksheet } from "exceljs";

const UNSAFE_FORMULA_PREFIX = /^[=+\-@\t\r\n]/;

export function sanitizeSpreadsheetText(value: string) {
  return UNSAFE_FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

export function sanitizeWorksheetStrings(worksheet: Worksheet) {
  worksheet.eachRow({ includeEmpty: true }, (row) => {
    row.eachCell({ includeEmpty: true }, (cell) => {
      if (typeof cell.value === "string") {
        cell.value = sanitizeSpreadsheetText(cell.value);
      }
    });
  });
}

import * as XLSX from "xlsx";

export type CalendarImportKind = "HOLIDAY" | "WEEKLY_OFF";

export interface CalendarImportRow {
  rowNumber: number;
  date: string;
  kind: CalendarImportKind;
  name: string;
  paid: boolean;
}

export interface CalendarImportParseResult {
  rows: CalendarImportRow[];
  errors: string[];
}

export interface CalendarImportEntries {
  holidays: Array<{ date: string; name: string; paid: boolean }>;
  weeklyOffs: string[];
}

export const CALENDAR_IMPORT_TEMPLATE_CSV = [
  "Date,Type,Name,Paid",
  "2026-01-01,Holiday,New Year,Yes",
  ",Weekly Off,SATURDAY,",
].join("\n");

export const WEEKDAY_NAMES = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

function cellText(value: unknown): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

function normalizeHeader(value: unknown): string {
  return cellText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return "";
    return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
  }

  const text = cellText(value);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const date = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    return date.toISOString().slice(0, 10) === text ? text : "";
  }

  const local = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!local) return "";
  const day = Number(local[1]);
  const month = Number(local[2]);
  const year = Number(local[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return "";
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseKind(raw: unknown): CalendarImportKind | null {
  const kind = normalizeHeader(raw).toUpperCase().replace(/\s+/g, "_");
  if (["HOLIDAY", "COMPANY_HOLIDAY"].includes(kind)) return "HOLIDAY";
  if (["WEEKLY_OFF", "WEEKLYOFF", "WEEKEND", "WEEK_OFF"].includes(kind)) {
    return "WEEKLY_OFF";
  }
  return null;
}

function parsePaid(raw: unknown): boolean | null {
  const value = cellText(raw).toLowerCase();
  if (["yes", "y", "true", "1", "paid"].includes(value)) return true;
  if (["no", "n", "false", "0", "unpaid"].includes(value)) return false;
  return null;
}

function weekdayForRow(date: string, name: string): string {
  const normalizedName = name.trim().toUpperCase();
  if (WEEKDAY_NAMES.includes(normalizedName as (typeof WEEKDAY_NAMES)[number])) {
    return normalizedName;
  }
  if (!date) return "";
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return WEEKDAY_NAMES[(weekday + 6) % 7];
}

function headerIndex(headers: string[], aliases: string[]): number {
  return headers.findIndex((header) => aliases.includes(normalizeHeader(header)));
}

export function parseCalendarImportWorkbook(
  buffer: ArrayBuffer
): CalendarImportParseResult {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  if (!workbook.SheetNames.length) {
    return { rows: [], errors: ["No worksheets found"] };
  }

  const sheet = workbook.SheetNames.map((name) =>
    XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], {
      header: 1,
      defval: "",
      raw: true,
    })
  )
    .map((matrix) => ({
      matrix,
      headerRowIndex: matrix.findIndex((cells) => {
        const headers = cells.map(normalizeHeader);
        return (
          headers.some((header) =>
            ["date", "holiday date", "off date"].includes(header)
          ) &&
          headers.some((header) =>
            ["type", "kind", "event type"].includes(header)
          )
        );
      }),
    }))
    .find(({ headerRowIndex }) => headerRowIndex >= 0);

  if (!sheet) {
    return {
      rows: [],
      errors: ["A header row with Date and Type columns is required"],
    };
  }

  const { matrix, headerRowIndex } = sheet;
  const headers = matrix[headerRowIndex].map(cellText);
  const dateColumn = headerIndex(headers, ["date", "holiday date", "off date"]);
  const typeColumn = headerIndex(headers, ["type", "kind", "event type"]);
  const nameColumn = headerIndex(headers, ["name", "holiday name", "event name"]);
  const paidColumn = headerIndex(headers, ["paid", "paid holiday"]);
  const rows: CalendarImportRow[] = [];
  const errors: string[] = [];

  matrix.slice(headerRowIndex + 1).forEach((cells, offset) => {
    if (!cells.some((cell) => cellText(cell))) return;
    const rowNumber = headerRowIndex + offset + 2;
    const date = normalizeDate(cells[dateColumn]);
    const kind = parseKind(cells[typeColumn]);
    const name = nameColumn >= 0 ? cellText(cells[nameColumn]) : "";
    const paidValue =
      kind === "WEEKLY_OFF"
        ? false
        : paidColumn >= 0
          ? parsePaid(cells[paidColumn])
          : true;

    if (!kind) errors.push(`Row ${rowNumber}: Type must be Holiday or Weekly Off`);
    if (kind === "HOLIDAY" && !date) errors.push(`Row ${rowNumber}: enter a valid date`);
    if (
      kind === "WEEKLY_OFF" &&
      cellText(cells[dateColumn]) &&
      !date
    ) {
      errors.push(`Row ${rowNumber}: enter a valid date`);
    }
    if (kind === "HOLIDAY" && !name) {
      errors.push(`Row ${rowNumber}: holiday name is required`);
    }
    if (kind === "HOLIDAY" && paidValue === null) {
      errors.push(`Row ${rowNumber}: Paid must be Yes or No`);
    }
    if (kind === "WEEKLY_OFF") {
      const weekday = weekdayForRow(date, name);
      if (!weekday) {
        errors.push(`Row ${rowNumber}: weekly-off name must be a weekday`);
      } else {
        rows.push({ rowNumber, date, kind, name: weekday, paid: false });
      }
      return;
    }
    if (date && kind && name && paidValue !== null) {
      rows.push({ rowNumber, date, kind, name, paid: paidValue });
    }
  });

  return { rows, errors };
}

export function toCalendarImportEntries(
  rows: CalendarImportRow[]
): CalendarImportEntries {
  const result = rows.reduce<CalendarImportEntries>(
    (entries, row) => {
      if (row.kind === "HOLIDAY") {
        entries.holidays.push({
          date: row.date,
          name: row.name,
          paid: row.paid,
        });
      } else {
        entries.weeklyOffs.push(row.name);
      }
      return entries;
    },
    { holidays: [], weeklyOffs: [] }
  );
  result.weeklyOffs = Array.from(new Set(result.weeklyOffs));
  return result;
}

export function validateCalendarImportRange(
  rows: CalendarImportRow[],
  from: string,
  to: string
): string[] {
  const validDate = (date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  };
  if (!validDate(from) || !validDate(to) || from > to) {
    return ["Enter a valid date range with the start on or before the end"];
  }
  return rows
    .filter(
      (row) =>
        row.kind === "HOLIDAY" && (row.date < from || row.date > to)
    )
    .map((row) => `Row ${row.rowNumber}: date must be between ${from} and ${to}`);
}

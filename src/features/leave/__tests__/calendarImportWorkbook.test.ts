import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import {
  CALENDAR_IMPORT_TEMPLATE_CSV,
  parseCalendarImportWorkbook,
  toCalendarImportEntries,
  validateCalendarImportRange,
} from "../utils/calendarImportWorkbook";

function workbookBuffer(rows: unknown[][]): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Calendar");
  return XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

describe("calendar import workbook parser", () => {
  it("parses holiday rows and weekday-name weekly offs with spreadsheet row numbers", () => {
    const result = parseCalendarImportWorkbook(
      workbookBuffer([
        ["Company Calendar"],
        ["Date", "Type", "Name", "Paid"],
        ["2026-01-01", "Holiday", "New Year", "Yes"],
        ["", "Weekly Off", "SATURDAY", ""],
      ])
    );

    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      {
        rowNumber: 3,
        date: "2026-01-01",
        kind: "HOLIDAY",
        name: "New Year",
        paid: true,
      },
      {
        rowNumber: 4,
        date: "",
        kind: "WEEKLY_OFF",
        name: "SATURDAY",
        paid: false,
      },
    ]);
  });

  it("parses Excel dates and rejects invalid holiday rows without importing them", () => {
    const result = parseCalendarImportWorkbook(
      workbookBuffer([
        ["Date", "Event Type", "Holiday Name", "Paid"],
        [new Date(Date.UTC(2026, 9, 2)), "Company Holiday", "Test Holiday", "Paid"],
        ["31/02/2026", "Holiday", "Invalid Date", "Yes"],
        ["2026-10-04", "Holiday", "", "Maybe"],
        ["2026-13-04", "Weekly Off", "", ""],
      ])
    );

    expect(result.rows).toEqual([
      {
        rowNumber: 2,
        date: "2026-10-02",
        kind: "HOLIDAY",
        name: "Test Holiday",
        paid: true,
      },
    ]);
    expect(result.errors).toEqual([
      "Row 3: enter a valid date",
      "Row 4: holiday name is required",
      "Row 4: Paid must be Yes or No",
      "Row 5: enter a valid date",
      "Row 5: weekly-off name must be a weekday",
    ]);
  });

  it("requires date and event type columns", () => {
    const result = parseCalendarImportWorkbook(
      workbookBuffer([
        ["Date", "Name"],
        ["2026-01-01", "Test Holiday"],
      ])
    );

    expect(result.rows).toEqual([]);
    expect(result.errors).toEqual([
      "A header row with Date and Type columns is required",
    ]);
  });

  it("provides an import template the parser accepts", () => {
    const bytes = new TextEncoder().encode(CALENDAR_IMPORT_TEMPLATE_CSV);
    const result = parseCalendarImportWorkbook(
      bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer
    );

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
  });

  it("separates holiday and weekly-off rows into import collections", () => {
    const rows = [
      {
          rowNumber: 8,
          date: "2026-01-01",
          kind: "HOLIDAY",
          name: "New Year",
          paid: true,
        },
      {
          rowNumber: 9,
          date: "",
          kind: "WEEKLY_OFF",
          name: "SUNDAY",
          paid: false,
        },
    ] as const;
    expect(toCalendarImportEntries([...rows])).toEqual({
      holidays: [{ date: "2026-01-01", name: "New Year", paid: true }],
      weeklyOffs: ["SUNDAY"],
    });
    expect(
      validateCalendarImportRange(
        [...rows],
        "2026-01-02",
        "2026-01-31"
      )
    ).toEqual([
      "Row 8: date must be between 2026-01-02 and 2026-01-31",
    ]);
    expect(validateCalendarImportRange([...rows], "2026-02-01", "2026-01-31")).toEqual([
      "Enter a valid date range with the start on or before the end",
    ]);
  });
});

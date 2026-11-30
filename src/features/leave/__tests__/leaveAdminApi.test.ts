import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAppStore } from "@/lib/store";
import { leaveApi } from "../api/leaveApi";
import type { LeaveCalendarImportRequest, LeavePolicy } from "../types/leave.types";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

function respond(data: unknown) {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json" },
  });
}

describe("leave policy and calendar API contracts", () => {
  it("gets and saves the direct policy DTO at the organization leave policy route", async () => {
    const policy: LeavePolicy = {
      leaveTypes: [
        {
          leaveTypeCode: "SL",
          monthlyGrantDays: 0.5,
          grants: [
            { dayOfMonth: 1, days: 0.25 },
            { dayOfMonth: 16, days: 0.25 },
          ],
        },
        {
          leaveTypeCode: "EL",
          annualGrantDays: 3,
          annualGrantMonth: 1,
          annualGrantDay: 1,
        },
      ],
      carryForwardCapDays: 30,
      availableBalanceCapDays: 30,
      effectiveFrom: "2026-11-30",
    };
    const policyRequest = {
      leaveTypes: policy.leaveTypes,
      carryForwardCapDays: policy.carryForwardCapDays,
      availableBalanceCapDays: policy.availableBalanceCapDays,
    };
    vi.stubGlobal("fetch", vi.fn()
      .mockImplementationOnce(() => Promise.resolve(respond(policy)))
      .mockImplementationOnce(() => Promise.resolve(respond(policy))));
    const store = createAppStore();

    const get = store.dispatch(leaveApi.endpoints.getLeavePolicy.initiate());
    expect(await get.unwrap()).toEqual(policy);
    const getRequest = vi.mocked(fetch).mock.calls[0][0] as Request;
    expect(new URL(getRequest.url).pathname).toBe("/api/leave/policy");
    expect(getRequest.method).toBe("GET");
    get.unsubscribe();

    const update = store.dispatch(leaveApi.endpoints.updateLeavePolicy.initiate(policyRequest));
    expect(await update.unwrap()).toEqual(policy);
    const updateRequest = vi.mocked(fetch).mock.calls[1][0] as Request;
    expect(new URL(updateRequest.url).pathname).toBe("/api/leave/policy");
    expect(updateRequest.method).toBe("PUT");
    expect(await updateRequest.json()).toEqual(policyRequest);
    store.dispatch(leaveApi.util.resetApiState());
  });

  it("uses weekday-name calendar requests and unwraps the import ApiResponse", async () => {
    const requestBody: LeaveCalendarImportRequest = {
      from: "2026-01-01",
      to: "2026-12-31",
      holidays: [{ date: "2026-01-26", name: "Republic Day", paid: true }],
      weeklyOffs: ["SATURDAY", "SUNDAY"],
    };
    const preview = {
      from: requestBody.from,
      to: requestBody.to,
      totalEntries: 105,
      validEntries: 105,
      invalidEntries: 0,
      errors: [],
      entries: [],
    };
    const imported = {
      from: requestBody.from,
      to: requestBody.to,
      createdEntries: 105,
      updatedEntries: 1,
      removedImportedEntries: 0,
      entries: [],
    };
    vi.stubGlobal("fetch", vi.fn()
      .mockImplementationOnce(() => Promise.resolve(respond(preview)))
      .mockImplementationOnce(() => Promise.resolve(respond({ success: true, data: imported }))));
    const store = createAppStore();

    const previewRequest = store.dispatch(
      leaveApi.endpoints.previewLeaveCalendarImport.initiate(requestBody)
    );
    expect(await previewRequest.unwrap()).toEqual(preview);
    const previewFetch = vi.mocked(fetch).mock.calls[0][0] as Request;
    expect(new URL(previewFetch.url).pathname).toBe("/api/leave/calendar/import/preview");
    expect(previewFetch.method).toBe("POST");
    expect(await previewFetch.json()).toEqual(requestBody);
    const importRequest = store.dispatch(
      leaveApi.endpoints.importLeaveCalendar.initiate(requestBody)
    );
    expect(await importRequest.unwrap()).toEqual(imported);
    const importFetch = vi.mocked(fetch).mock.calls[1][0] as Request;
    expect(new URL(importFetch.url).pathname).toBe("/api/leave/calendar/import");
    expect(importFetch.method).toBe("POST");
    expect(await importFetch.json()).toEqual(requestBody);
    store.dispatch(leaveApi.util.resetApiState());
  });
});

"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRuntimePermissions } from "@/features/partner-saas/runtime/permissions";
import {
  useGetLeavePolicyQuery,
  useImportLeaveCalendarMutation,
  usePreviewLeaveCalendarImportMutation,
  useUpdateLeavePolicyMutation,
} from "../api/leaveApi";
import type {
  LeaveCalendarImportPreviewResponse,
  LeavePolicy,
  LeavePolicyRequest,
  LeavePolicyType,
} from "../types/leave.types";
import {
  CALENDAR_IMPORT_TEMPLATE_CSV,
  parseCalendarImportWorkbook,
  toCalendarImportEntries,
  validateCalendarImportRange,
  type CalendarImportRow,
} from "../utils/calendarImportWorkbook";

export function LeavePolicyManagement() {
  const { can } = useRuntimePermissions();
  const policyQuery = useGetLeavePolicyQuery();
  const [savePolicy, saveState] = useUpdateLeavePolicyMutation();
  const [draft, setDraft] = useState<LeavePolicyRequest | null>(null);
  const policy = draft ?? policyRequestFromResponse(policyQuery.data);

  function updateType(index: number, patch: Partial<LeavePolicyType>) {
    setDraft((current) => {
      const source = current ?? policyQuery.data;
      if (!source) return current;
      return {
        ...source,
        leaveTypes: source.leaveTypes.map((type, typeIndex) =>
          typeIndex === index ? { ...type, ...patch } : type
        ),
      };
    });
  }

  async function handleSave() {
    if (!policy) return;
    try {
      const saved = await savePolicy(policy).unwrap();
      setDraft(policyRequestFromResponse(saved));
      toast.success("Leave policy saved. Existing balances were not recalculated.");
    } catch {
      toast.error("Unable to save the leave policy.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leave policy</CardTitle>
        <CardDescription>
          Configure prospective grants and organization-wide balance caps. Changes do not recalculate existing balances.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {policyQuery.isError ? <p role="alert" className="text-sm text-destructive">Unable to load the leave policy.</p> : null}
        {policyQuery.data?.effectiveFrom ? (
          <p className="text-xs text-muted-foreground">
            Current policy effective from {policyQuery.data.effectiveFrom}.
          </p>
        ) : null}
        {policyQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading leave policy...</p> : !policy ? null : (
          <>
            <div className="space-y-4">
              {policy.leaveTypes.map((type, index) => (
                <div key={type.leaveTypeCode} className="rounded-md border p-3">
                  <h3 className="mb-3 text-sm font-semibold">{type.leaveTypeCode}</h3>
                  {type.monthlyGrantDays !== undefined ? (
                    <>
                      <NumberField
                        label="Monthly grant days"
                        value={type.monthlyGrantDays}
                        onChange={(value) => updateType(index, { monthlyGrantDays: value })}
                      />
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {(type.grants ?? []).map((grant, grantIndex) => (
                          <div key={`${type.leaveTypeCode}-${grantIndex}`} className="grid grid-cols-2 gap-2">
                            <NumberField
                              label={`Grant ${grantIndex + 1} day of month`}
                              value={grant.dayOfMonth}
                              min={1}
                              max={31}
                              step={1}
                              onChange={(value) => updateType(index, {
                                grants: (type.grants ?? []).map((item, currentIndex) =>
                                  currentIndex === grantIndex ? { ...item, dayOfMonth: value } : item
                                ),
                              })}
                            />
                            <NumberField
                              label="Grant days"
                              value={grant.days}
                              onChange={(value) => updateType(index, {
                                grants: (type.grants ?? []).map((item, currentIndex) =>
                                  currentIndex === grantIndex ? { ...item, days: value } : item
                                ),
                              })}
                            />
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <NumberField
                        label="Annual grant days"
                        value={type.annualGrantDays ?? 0}
                        onChange={(value) => updateType(index, { annualGrantDays: value })}
                      />
                      <NumberField
                        label="Grant month"
                        value={type.annualGrantMonth ?? 1}
                        min={1}
                        max={12}
                        step={1}
                        onChange={(value) => updateType(index, { annualGrantMonth: value })}
                      />
                      <NumberField
                        label="Grant day"
                        value={type.annualGrantDay ?? 1}
                        min={1}
                        max={31}
                        step={1}
                        onChange={(value) => updateType(index, { annualGrantDay: value })}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Combined carry-forward cap (days)"
                value={policy.carryForwardCapDays}
                onChange={(value) => setDraft({ ...policy, carryForwardCapDays: value })}
              />
              <NumberField
                label="Total available balance cap (days)"
                value={policy.availableBalanceCapDays}
                onChange={(value) => setDraft({ ...policy, availableBalanceCapDays: value })}
              />
            </div>
            <Button disabled={!can("PUT", "/api/leave/policy") || saveState.isLoading || policyQuery.isLoading || !policy.leaveTypes.length} onClick={() => void handleSave()}>
              {saveState.isLoading ? "Saving..." : "Save leave policy"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 0.25,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="block space-y-1 text-xs text-muted-foreground">
      {label}
      <Input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}

export function LeaveCalendarImportManagement() {
  const { can } = useRuntimePermissions();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<CalendarImportRow[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<LeaveCalendarImportPreviewResponse | null>(null);
  const [previewImport, previewState] = usePreviewLeaveCalendarImportMutation();
  const [importCalendar, importState] = useImportLeaveCalendarMutation();
  const rangeErrors = useMemo(
    () => from && to ? validateCalendarImportRange(rows, from, to) : [],
    [from, rows, to]
  );
  const entries = useMemo(() => toCalendarImportEntries(rows), [rows]);

  async function handleFile(file?: File) {
    setPreview(null);
    setRows([]);
    setFileErrors([]);
    setFileName(file?.name ?? "");
    if (!file) return;
    try {
      const result = parseCalendarImportWorkbook(await file.arrayBuffer());
      setRows(result.rows);
      setFileErrors(result.errors);
    } catch {
      setFileErrors(["Unable to read this workbook. Upload a valid XLSX or CSV file."]);
    }
  }

  async function handlePreview() {
    if (!can("POST", "/api/leave/calendar/import/preview") || !from || !to || fileErrors.length || rangeErrors.length || !rows.length) return;
    try {
      const response = await previewImport({ from, to, ...entries }).unwrap();
      setPreview(response);
    } catch {
      setPreview(null);
      toast.error("Unable to preview the company calendar import.");
    }
  }

  async function handleImport() {
    if (!can("POST", "/api/leave/calendar/import") || !preview || preview.invalidEntries !== 0 || preview.totalEntries === 0) return;
    try {
      await importCalendar({ from, to, ...entries }).unwrap();
      toast.success("Company calendar imported.");
      setPreview(null);
    } catch {
      toast.error("Unable to import the company calendar.");
    }
  }

  const canPreview = Boolean(from && to && rows.length && !fileErrors.length && !rangeErrors.length);
  const canImport = Boolean(
    preview &&
    preview.totalEntries > 0 &&
    preview.invalidEntries === 0 &&
    preview.errors.length === 0
  );

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([CALENDAR_IMPORT_TEMPLATE_CSV], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "company-calendar-template.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import company calendar</CardTitle>
        <CardDescription>
          Import holidays and weekday names (for example SATURDAY and SUNDAY) for an inclusive date range. Weekly-off imports do not change organization weekend settings.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-muted-foreground">From date<Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPreview(null); }} /></label>
          <label className="space-y-1 text-xs text-muted-foreground">To date<Input type="date" min={from || undefined} value={to} onChange={(event) => { setTo(event.target.value); setPreview(null); }} /></label>
        </div>
        <label className="block space-y-1 text-xs text-muted-foreground">
          Calendar workbook (Date, Type, Name, Paid)
          <Input type="file" accept=".xlsx,.xls,.csv" onChange={(event) => void handleFile(event.target.files?.[0])} />
        </label>
        <Button type="button" size="sm" variant="outline" onClick={downloadTemplate}>Download template</Button>
        {fileName ? <p className="text-xs text-muted-foreground">Selected: {fileName} · {rows.length} parsed rows</p> : null}
        {[...fileErrors, ...rangeErrors].length ? (
          <ul role="alert" className="list-inside list-disc space-y-1 text-sm text-destructive">
            {[...fileErrors, ...rangeErrors].map((error, index) => <li key={`${error}-${index}`}>{error}</li>)}
          </ul>
        ) : null}
        <Button variant="outline" disabled={!can("POST", "/api/leave/calendar/import/preview") || !canPreview || previewState.isLoading} onClick={() => void handlePreview()}>
          {previewState.isLoading ? "Validating..." : "Preview import"}
        </Button>
        {preview ? <CalendarImportPreview response={preview} /> : null}
        {preview ? (
          <Button disabled={!can("POST", "/api/leave/calendar/import") || !canImport || importState.isLoading} onClick={() => void handleImport()}>
            {importState.isLoading ? "Importing..." : "Import calendar"}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CalendarImportPreview({ response }: { response: LeaveCalendarImportPreviewResponse }) {
  return (
    <div className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">
        {response.validEntries} valid · {response.invalidEntries} invalid · {response.totalEntries} total entries
      </p>
      {response.errors.length ? (
        <ul role="alert" className="list-inside list-disc space-y-1 text-sm text-destructive">
          {response.errors.map((error, index) => <li key={`${error}-${index}`}>{error}</li>)}
        </ul>
      ) : null}
      <ul className="max-h-64 space-y-2 overflow-auto text-sm">
        {response.entries.map((entry, index) => (
          <li key={`${entry.date}-${entry.type}-${index}`} className="rounded border p-2">
            <span className={entry.valid ? "font-medium text-emerald-700" : "font-medium text-destructive"}>
              {entry.date} · {entry.type === "WEEKLY_OFF" ? entry.name : `${entry.name} (${entry.paid ? "paid" : "unpaid"})`}
            </span>
            {entry.errors.length ? <ul className="mt-1 list-inside list-disc text-xs text-destructive">{entry.errors.map((error, errorIndex) => <li key={`${error}-${errorIndex}`}>{error}</li>)}</ul> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function policyRequestFromResponse(
  policy: LeavePolicy | undefined
): LeavePolicyRequest | null {
  if (!policy) return null;
  const { leaveTypes, carryForwardCapDays, availableBalanceCapDays } = policy;
  return { leaveTypes, carryForwardCapDays, availableBalanceCapDays };
}

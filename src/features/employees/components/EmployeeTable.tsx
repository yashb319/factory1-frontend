"use client";

import {
  Eye,
  MoreHorizontal,
  Pencil,
  QrCode,
  Trash2,
  ArrowUpDown,
  UserMinus,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Employee } from "../types/employee.types";
import { useRuntimePermissions } from "@/features/partner-saas/runtime/permissions";
import { DEFAULT_EMPLOYEE_COLUMNS, EmployeeColumnSelector, useEmployeeColumns } from "./EmployeeColumnSelector";

interface Props {
  employees: Employee[];
  loading: boolean;
  onView: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
  onOffboard: (employee: Employee) => void;
  onSort: (field: string) => void;
  selectedIds: string[];
  onToggleSelected: (id: string) => void;
}

export function EmployeeTable({
  employees,
  loading,
  onView,
  onEdit,
  onDelete,
  onOffboard,
  onSort,
  selectedIds,
  onToggleSelected,
}: Props) {
  const { contextual, can } = useRuntimePermissions();
  const columns = useEmployeeColumns(DEFAULT_EMPLOYEE_COLUMNS);
  const has = (id: string) => columns.visibleColumns.includes(id);
  const hasVisibleColumns = DEFAULT_EMPLOYEE_COLUMNS.some(has);
  const columnCount = employeeColumnCount(columns.visibleColumns);
  const [qrEmployee, setQrEmployee] = useState<Employee | null>(null);
  const qrPayload = useMemo(() => {
    if (!qrEmployee) return "";
    return JSON.stringify({
      employeeCode: qrEmployee.employeeCode,
      name: qrEmployee.name,
    });
  }, [qrEmployee]);
  const qrUrl = qrPayload
    ? `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrPayload)}`
    : "";

  return (
    <>
      <div className="rounded-xl border bg-card">
        <div className="flex justify-end p-3">
          <EmployeeColumnSelector columns={columns} />
        </div>
        <div className="overflow-x-auto">
        <Table className="responsive-table">
          <TableHeader>
            <TableRow>
              {has("select") && <TableHead>
                <span className="sr-only">Select</span>
              </TableHead>}
              {has("employeeCode") && <TableHead>
                <Button variant="ghost" size="sm" onClick={() => onSort("employeeCode")}>
                  Code <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>}

              {has("name") && <TableHead>
                <Button variant="ghost" size="sm" onClick={() => onSort("name")}>
                  Name <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>}

              {has("department") && <TableHead>Department</TableHead>}
              {has("designation") && <TableHead>Designation</TableHead>}
              {has("location") && <TableHead>Location</TableHead>}
              {has("reportingTo") && <TableHead>Reporting To</TableHead>}
              {has("salary") && <TableHead>Salary</TableHead>}
              {has("status") && <TableHead>Status</TableHead>}
              {has("action") && <TableHead className="w-[70px] text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading &&
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={columnCount}>
                    <div className="h-8 animate-pulse rounded-md bg-muted" />
                  </TableCell>
                </TableRow>
              ))}

            {!loading && !hasVisibleColumns && (
              <TableRow>
                <TableCell colSpan={1} className="h-32 text-center text-muted-foreground">
                  No columns selected. Use Columns to add them back.
                </TableCell>
              </TableRow>
            )}

            {!loading && hasVisibleColumns && employees.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-32 text-center text-muted-foreground">
                  No employees found.
                </TableCell>
              </TableRow>
            )}

            {!loading && hasVisibleColumns &&
              employees.map((employee) => (
                <TableRow key={employee.id}>
                  {has("select") && <TableCell data-label="Select">
                    {!contextual && !employee.accountActivated && employee.email ? (
                      <Checkbox
                        checked={selectedIds.includes(employee.id)}
                        onCheckedChange={() => onToggleSelected(employee.id)}
                        aria-label={`Select ${employee.name} for invitation`}
                      />
                    ) : null}
                  </TableCell>}
                  {has("employeeCode") && <TableCell className="font-medium" data-label="Code">
                    {employee.employeeCode}
                  </TableCell>}

                  {has("name") && <TableCell data-label="Name">
                    <div>
                      <p className="font-medium">{employee.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {employee.mobile ||
                          employee.phone ||
                          employee.email ||
                          "No contact"}
                      </p>
                    </div>
                  </TableCell>}

                  {has("department") && <TableCell data-label="Department">{employee.department || "-"}</TableCell>}
                  {has("designation") && <TableCell data-label="Designation">{employee.designation || "-"}</TableCell>}
                  {has("location") && <TableCell data-label="Location">{employee.location || "-"}</TableCell>}
                  {has("reportingTo") && <TableCell data-label="Reporting To">
                    {employee.reportingToEmployeeName || employee.reportingToEmployeeCode || "-"}
                  </TableCell>}

                  {has("salary") && <TableCell data-label="Salary">
                    {employee.salaryConfigurationType === "COMPONENTS" ? (
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium">Monthly components</p>
                        {(employee.salaryComponents ?? []).map((component) => (
                          <p
                            key={`${component.name}-${component.type}`}
                            className="text-xs text-muted-foreground"
                          >
                            {component.name}: ₹{component.amount.toLocaleString("en-IN")}
                          </p>
                        ))}
                      </div>
                    ) : employee.salaryConfigurationType === "UNCONFIGURED" ||
                      (employee.salaryConfigurationType === undefined &&
                        employee.salaryRate == null) ? (
                      <span className="text-sm text-amber-700">Not configured</span>
                    ) : (
                      <>
                        ₹{employee.salaryRate ?? 0}{" "}
                        <span className="text-xs text-muted-foreground">
                          / {employee.salaryType?.toLowerCase() ?? "legacy"}
                        </span>
                      </>
                    )}
                  </TableCell>}

                  {has("status") && <TableCell data-label="Status">
                    <Badge
                      variant={
                        employee.status === "ACTIVE" ? "default" : "secondary"
                      }
                    >
                      {employee.status}
                    </Badge>
                  </TableCell>}

                  {has("action") && <TableCell className="text-right" data-label="Action">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onView(employee)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View
                        </DropdownMenuItem>

                        <DropdownMenuItem disabled={!can("PUT", `/api/employees/${employee.id}`)} onClick={() => onEdit(employee)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>

                        <DropdownMenuItem disabled={contextual} onClick={() => setQrEmployee(employee)}>
                          <QrCode className="mr-2 h-4 w-4" />
                          Attendance QR
                        </DropdownMenuItem>

                        <DropdownMenuItem
                          disabled={contextual}
                          onClick={() => onOffboard(employee)}
                          className="text-amber-700"
                        >
                          <UserMinus className="mr-2 h-4 w-4" />
                          Resignation &amp; F&amp;F
                        </DropdownMenuItem>

                        <DropdownMenuItem
                          disabled={!can("DELETE", `/api/employees/${employee.id}`)}
                          onClick={() => onDelete(employee)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>}
                </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      </div>

      <Dialog open={Boolean(qrEmployee)} onOpenChange={(open) => !open && setQrEmployee(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Attendance QR</DialogTitle>
            <DialogDescription>
              Scan this from the Factory1 capture station to mark attendance.
            </DialogDescription>
          </DialogHeader>

          {qrEmployee ? (
            <div className="space-y-4">
              <div className="rounded-lg border bg-white p-4 text-center">
                <img
                  src={qrUrl}
                  alt={`${qrEmployee.employeeCode} attendance QR`}
                  className="mx-auto h-auto w-full max-w-[240px]"
                />
              </div>
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-medium text-slate-950">
                  {qrEmployee.employeeCode} · {qrEmployee.name}
                </p>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {qrPayload}
                </p>
              </div>
              <Button type="button" className="w-full" onClick={() => window.print()}>
                Print QR
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function employeeColumnCount(visibleColumns: readonly string[]) {
  return Math.max(1, DEFAULT_EMPLOYEE_COLUMNS.filter((id) => visibleColumns.includes(id)).length);
}

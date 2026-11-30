"use client";

import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { skipToken } from "@reduxjs/toolkit/query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSelector } from "@/lib/hook";
import { useRuntimePermissions } from "@/features/partner-saas/runtime/permissions";
import { useGetEmployeeTableViewQuery, useUpdateEmployeeTableViewMutation } from "../api/employeeApi";

export const EMPLOYEE_COLUMNS = [
  { id: "select", label: "Select" },
  { id: "employeeCode", label: "Code" },
  { id: "name", label: "Name" },
  { id: "department", label: "Department" },
  { id: "designation", label: "Designation" },
  { id: "location", label: "Location" },
  { id: "reportingTo", label: "Reporting To" },
  { id: "salary", label: "Salary" },
  { id: "status", label: "Status" },
  { id: "action", label: "Action" },
] as const;

export const DEFAULT_EMPLOYEE_COLUMNS = EMPLOYEE_COLUMNS.map((column) => column.id);
export const DEFAULT_TALLY_EMPLOYEE_COLUMNS = DEFAULT_EMPLOYEE_COLUMNS.filter(
  (id) => id !== "location" && id !== "reportingTo"
);

export function useEmployeeColumns(defaultColumns: readonly string[]) {
  const user = useAppSelector((state) => state.auth.user);
  const { can } = useRuntimePermissions();
  const identity = user && user.id && user.organizationId &&
    ["OWNER", "ADMIN", "MANAGEMENT"].includes(user.role) &&
    can("GET", "/api/employees/table-view") && can("PUT", "/api/employees/table-view")
    ? { userId: user.id, organizationId: user.organizationId }
    : null;
  const query = useGetEmployeeTableViewQuery(identity ?? skipToken);
  const [update, updateState] = useUpdateEmployeeTableViewMutation();
  const visibleColumns = query.currentData?.visibleColumns ?? defaultColumns;

  async function setColumn(id: string, checked: boolean) {
    if (!identity || !query.currentData || updateState.isLoading) return;
    const next = checked
      ? [...visibleColumns.filter((column) => column !== id), id]
      : visibleColumns.filter((column) => column !== id);
    try {
      await update({ ...identity, visibleColumns: next }).unwrap();
    } catch {
      toast.error("Could not save employee columns. Your saved view was not changed.");
    }
  }

  return { visibleColumns, setColumn, query, saving: updateState.isLoading, available: Boolean(identity) };
}

export function EmployeeColumnSelector({
  columns,
  includeActions = true,
}: {
  columns: ReturnType<typeof useEmployeeColumns>;
  includeActions?: boolean;
}) {
  if (!columns.available) return null;
  if (columns.query.isError) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => columns.query.refetch()}>
        Retry loading columns
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={!columns.query.currentData || columns.saving}>
          <SlidersHorizontal className="mr-2 h-4 w-4" />
          Columns
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {EMPLOYEE_COLUMNS.filter((column) => includeActions || (column.id !== "select" && column.id !== "action")).map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={columns.visibleColumns.includes(column.id)}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) => void columns.setColumn(column.id, checked)}
            disabled={columns.saving}
          >
            {column.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { humanizeEnum } from "@/lib/format";
import type { Customer } from "../types/customer.types";
import { useRuntimePermissions } from "@/features/partner-saas/runtime/permissions";

type Props = {
  customers: Customer[];
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
  canDelete: boolean;
};

export function CustomerTable({
  customers,
  page,
  totalPages,
  totalElements,
  onPageChange,
  onEdit,
  onDelete,
  canDelete,
}: Props) {
  const { can } = useRuntimePermissions();
  return (
    <div className="rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="responsive-table w-full min-w-[1000px] text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left">Customer</th>
              <th className="px-4 py-3 text-left">Contact</th>
              <th className="px-4 py-3 text-left">GST</th>
              <th className="px-4 py-3 text-left">Location</th>
              <th className="px-4 py-3 text-left">Payment Terms</th>
              <th className="px-4 py-3 text-left">Data Score</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No customers found.
                </td>
              </tr>
            ) : (
              customers.map((customer) => (
                <tr key={customer.id} className="border-b">
                  <td className="px-4 py-3" data-label="Customer">
                    <div className="font-medium">{customer.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {customer.customerCode}
                    </div>
                  </td>

                  <td className="px-4 py-3" data-label="Contact">
                    <div>{customer.contactPerson || "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      {customer.phone || "-"}
                    </div>
                  </td>

                  <td className="px-4 py-3" data-label="GST">
                    {customer.gstNumber || "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Location">
                    {[customer.city, customer.state, customer.pincode]
                      .filter(Boolean)
                      .join(", ") ||
                      "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Payment Terms">
                    {customer.paymentTerms || "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Data Score">
                    <Badge
                      variant={
                        customer.dataCompletenessScore >= 70
                          ? "default"
                          : "secondary"
                      }
                    >
                      {customer.dataCompletenessScore}%
                    </Badge>
                  </td>

                  <td className="px-4 py-3" data-label="Status">
                    <Badge
                      variant={
                        customer.status === "ACTIVE" ? "default" : "outline"
                      }
                    >
                      {humanizeEnum(customer.status)}
                    </Badge>
                  </td>

                  <td className="px-4 py-3" data-label="Actions">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onEdit(customer)}
                        disabled={!can("PUT", `/api/customers/${customer.id}`)}
                      >
                        Edit
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onDelete(customer)}
                        disabled={!canDelete || !can("DELETE", `/api/customers/${customer.id}`)}
                      >
                        Disable
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-muted-foreground">
          Total {totalElements} customer(s)
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 0}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {page + 1} of {Math.max(totalPages, 1)}
          </span>

          <Button
            size="sm"
            variant="outline"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { humanizeEnum } from "@/lib/format";
import type { Supplier } from "../types/supplier.types";
import { useRuntimePermissions } from "@/features/partner-saas/runtime/permissions";

type Props = {
  suppliers: Supplier[];
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  canDelete: boolean;
};

export function SupplierTable({
  suppliers,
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
              <th className="px-4 py-3 text-left">Supplier</th>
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
            {suppliers.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  No suppliers found.
                </td>
              </tr>
            ) : (
              suppliers.map((supplier) => (
                <tr key={supplier.id} className="border-b">
                  <td className="px-4 py-3" data-label="Supplier">
                    <div className="font-medium">{supplier.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {supplier.supplierCode}
                    </div>
                  </td>

                  <td className="px-4 py-3" data-label="Contact">
                    <div>{supplier.contactPerson || "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      {supplier.phone || "-"}
                    </div>
                  </td>

                  <td className="px-4 py-3" data-label="GST">
                    {supplier.gstNumber || "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Location">
                    {[supplier.city, supplier.state, supplier.pincode]
                      .filter(Boolean)
                      .join(", ") || "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Payment Terms">
                    {supplier.paymentTerms || "-"}
                  </td>

                  <td className="px-4 py-3" data-label="Data Score">
                    <Badge variant={supplier.dataCompletenessScore >= 70 ? "default" : "secondary"}>
                      {supplier.dataCompletenessScore}%
                    </Badge>
                  </td>

                  <td className="px-4 py-3" data-label="Status">
                    <Badge variant={supplier.status === "ACTIVE" ? "default" : "outline"}>
                      {humanizeEnum(supplier.status)}
                    </Badge>
                  </td>

                  <td className="px-4 py-3" data-label="Actions">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" disabled={!can("PUT", `/api/suppliers/${supplier.id}`)} onClick={() => onEdit(supplier)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" disabled={!canDelete || !can("DELETE", `/api/suppliers/${supplier.id}`)} onClick={() => onDelete(supplier)}>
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
          Total {totalElements} supplier(s)
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" disabled={page <= 0} onClick={() => onPageChange(page - 1)}>
            Previous
          </Button>
          <span className="text-sm">
            Page {page + 1} of {Math.max(totalPages, 1)}
          </span>
          <Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

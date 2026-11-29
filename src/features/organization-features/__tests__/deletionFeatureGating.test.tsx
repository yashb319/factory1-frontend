import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TallyMasterList } from "@/components/layout/TallyMasterList";
import { FEATURE_KEYS, FEATURE_LABELS, isFeatureEnabled } from "@/config/featureGating";
import { CustomerTable } from "@/features/customers/components/CustomerTable";
import type { Customer } from "@/features/customers/types/customer.types";
import { SupplierTable } from "@/features/suppliers/components/SupplierTable";
import type { Supplier } from "@/features/suppliers/types/supplier.types";

const customer: Customer = {
  id: "customer-1",
  customerCode: "C-001",
  name: "Acme Customer",
  status: "ACTIVE",
  dataCompletenessScore: 90,
};

const supplier: Supplier = {
  id: "supplier-1",
  supplierCode: "S-001",
  name: "Acme Supplier",
  status: "ACTIVE",
  dataCompletenessScore: 90,
};

describe("entity deletion feature gates", () => {
  it("defines independent admin labels and ordering for each deletion feature", () => {
    expect(FEATURE_KEYS.slice(-3)).toEqual([
      "customer_deletion",
      "supplier_deletion",
      "product_deletion",
    ]);
    expect(FEATURE_LABELS).toMatchObject({
      customer_deletion: "Customer Deletion",
      supplier_deletion: "Supplier Deletion",
      product_deletion: "Product Deletion",
    });
  });

  it("fails open while feature state is unavailable and gates only the omitted entity", () => {
    expect(isFeatureEnabled(undefined, "customer_deletion")).toBe(true);

    const enabled = ["customer_deletion"];
    expect(isFeatureEnabled(enabled, "customer_deletion")).toBe(true);
    expect(isFeatureEnabled(enabled, "supplier_deletion")).toBe(false);
    expect(isFeatureEnabled(enabled, "product_deletion")).toBe(false);

    expect(isFeatureEnabled(["supplier_deletion"], "customer_deletion")).toBe(false);
    expect(isFeatureEnabled(["supplier_deletion"], "supplier_deletion")).toBe(true);
    expect(isFeatureEnabled(["product_deletion"], "product_deletion")).toBe(true);
    expect(isFeatureEnabled(["product_deletion"], "supplier_deletion")).toBe(false);
  });

  it("disables customer and supplier table deletion actions without affecting edit", () => {
    const onDeleteCustomer = vi.fn();
    const onEditCustomer = vi.fn();
    const onDeleteSupplier = vi.fn();
    const onEditSupplier = vi.fn();

    const { rerender } = render(
      <CustomerTable
        customers={[customer]}
        page={0}
        totalPages={1}
        totalElements={1}
        onPageChange={vi.fn()}
        onEdit={onEditCustomer}
        onDelete={onDeleteCustomer}
        canDelete={false}
      />
    );

    expect(screen.getByRole("button", { name: "Disable" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();

    rerender(
      <SupplierTable
        suppliers={[supplier]}
        page={0}
        totalPages={1}
        totalElements={1}
        onPageChange={vi.fn()}
        onEdit={onEditSupplier}
        onDelete={onDeleteSupplier}
        canDelete={false}
      />
    );

    expect(screen.getByRole("button", { name: "Disable" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
    expect(onDeleteCustomer).not.toHaveBeenCalled();
    expect(onEditCustomer).not.toHaveBeenCalled();
    expect(onDeleteSupplier).not.toHaveBeenCalled();
    expect(onEditSupplier).not.toHaveBeenCalled();
  });

  it("blocks Tally delete shortcut when disabled and preserves the Y confirmation path when enabled", async () => {
    const onDeleteItem = vi.fn().mockResolvedValue(undefined);
    const props = {
      title: "Customers",
      items: [{ id: "customer-1", name: "Acme Customer" }],
      columns: [{ key: "name", label: "Name" }],
      fields: [],
      isFetching: false,
      onSelectItem: vi.fn(),
      onCreateItem: vi.fn(),
      onUpdateItem: vi.fn(),
      onDeleteItem,
      isCreating: false,
      isUpdating: false,
      onBack: vi.fn(),
    };

    const { rerender } = render(<TallyMasterList {...props} canDelete={false} />);
    fireEvent.keyDown(document.body, { key: "d" });
    expect(screen.queryByText("Delete?")).not.toBeInTheDocument();
    expect(screen.queryByText("D: Delete")).not.toBeInTheDocument();
    expect(onDeleteItem).not.toHaveBeenCalled();

    rerender(<TallyMasterList {...props} canDelete />);
    fireEvent.keyDown(document.body, { key: "d" });
    expect(screen.getByText("Delete?")).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "y" });

    await waitFor(() => expect(onDeleteItem).toHaveBeenCalledWith("customer-1"));
  });
});

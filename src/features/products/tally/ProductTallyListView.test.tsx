import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductTallyListView } from "./ProductTallyListView";

const mocks = vi.hoisted(() => ({
  deleteProduct: vi.fn(),
  enabledFeatures: [] as string[],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/hook", () => ({
  useAppSelector: (selector: (state: { auth: { user: { platformAdmin: boolean } } }) => unknown) =>
    selector({ auth: { user: { platformAdmin: false } } }),
}));

vi.mock("@/features/organization-features/api/organizationFeaturesApi", () => ({
  useGetOrganizationFeaturesQuery: () => ({
    data: { data: { enabledFeatures: mocks.enabledFeatures } },
  }),
}));

vi.mock("../api/productsApi", () => ({
  useGetProductsQuery: () => ({
    data: {
      content: [{
        id: "product-1",
        productCode: "P-001",
        name: "Sample Product",
        finishedGoodInventoryItemId: "inventory-1",
        unit: "PCS",
        hasBom: false,
        active: true,
      }],
    },
    isLoading: false,
  }),
  useUpdateProductMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteProductMutation: () => [mocks.deleteProduct],
}));

vi.mock("@/features/inventory/api/inventoryApi", () => ({
  useGetInventoryItemsQuery: () => ({ data: { content: [] } }),
}));

describe("ProductTallyListView deletion gate", () => {
  beforeEach(() => {
    mocks.enabledFeatures = [];
    mocks.deleteProduct.mockReset();
    mocks.deleteProduct.mockReturnValue({
      unwrap: () => Promise.resolve(undefined),
    });
  });

  it("does not open a delete confirmation from the D shortcut when product deletion is disabled", () => {
    render(<ProductTallyListView />);

    fireEvent.keyDown(document.body, { key: "d" });

    expect(screen.queryByText("Delete?")).not.toBeInTheDocument();
    expect(screen.queryByText("D: Delete")).not.toBeInTheDocument();
    expect(mocks.deleteProduct).not.toHaveBeenCalled();
  });

  it("keeps the confirmation shortcut when product deletion is enabled", async () => {
    mocks.enabledFeatures = ["product_deletion"];
    render(<ProductTallyListView />);

    fireEvent.keyDown(document.body, { key: "d" });
    expect(screen.getByText("Delete?")).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "y" });

    await waitFor(() => expect(mocks.deleteProduct).toHaveBeenCalledWith("product-1"));
  });
});

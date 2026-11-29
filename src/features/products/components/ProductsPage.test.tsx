import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductsPage } from "./ProductsPage";

const mocks = vi.hoisted(() => ({
  enabledFeatures: [] as string[],
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/hook", () => ({
  useAppSelector: (selector: (state: { auth: { user: object } }) => unknown) =>
    selector({ auth: { user: { role: "OWNER", platformAdmin: false } } }),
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
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDeleteProductMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock("@/features/inventory/api/inventoryApi", () => ({
  useGetInventoryItemsQuery: () => ({ data: { content: [] } }),
}));

vi.mock("../utils/costingAccess", () => ({
  canManageProductOperations: () => true,
  canManageProductCosting: () => false,
  canRefreshProfitRecommendations: () => false,
  isProductCostingEnabled: () => false,
}));

vi.mock("@/features/ai/lib/profitAdvisor", () => ({
  canUseProfitAdvisor: () => false,
}));

vi.mock("@/features/import-export/hooks/useLogDataJob", () => ({
  useLogDataJob: () => vi.fn(),
}));

vi.mock("../api/costingApi", () => ({
  useGetCostingPoliciesQuery: () => ({
    data: { content: [] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useSaveCostingPolicyMutation: () => [vi.fn(), { isLoading: false, isError: false }],
  usePublishCostingPolicyMutation: () => [vi.fn(), { isLoading: false, isError: false }],
  useCreateCostingPolicyVersionMutation: () => [vi.fn(), { isLoading: false, isError: false }],
  useLazyPreviewProductCostingQuery: () => [vi.fn(), {
    data: null, isLoading: false, isError: false, reset: vi.fn(),
  }],
  useFreezeProductCostingMutation: () => [vi.fn(), {
    data: null, isLoading: false, isError: false, reset: vi.fn(),
  }],
}));

vi.mock("./ProductFormDialog", () => ({ ProductFormDialog: () => null }));
vi.mock("./BomDialog", () => ({ BomDialog: () => null }));
vi.mock("./ProductionDialog", () => ({ ProductionDialog: () => null }));
vi.mock("./CostingPolicyDialog", () => ({ CostingPolicyDialog: () => null }));
vi.mock("./ProductCostingDialog", () => ({ ProductCostingDialog: () => null }));
vi.mock("./ProfitabilityWorkspace", () => ({ ProfitabilityWorkspace: () => null }));
vi.mock("./ProfitCenterWorkspace", () => ({ ProfitCenterWorkspace: () => null }));

describe("ProductsPage deletion gate", () => {
  beforeEach(() => {
    mocks.enabledFeatures = [];
  });

  it("hides only product deletion while preserving product editing", async () => {
    render(<ProductsPage />);

    await userEvent.click(screen.getByRole("button", { name: "Product actions for Sample Product" }));

    expect(screen.queryByRole("menuitem", { name: "Delete product" })).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Edit product" })).toBeInTheDocument();
  });

  it("shows product deletion when its independent feature is enabled", async () => {
    mocks.enabledFeatures = ["product_deletion"];
    render(<ProductsPage />);

    await userEvent.click(screen.getByRole("button", { name: "Product actions for Sample Product" }));

    expect(screen.getByRole("menuitem", { name: "Delete product" })).toBeInTheDocument();
  });
});

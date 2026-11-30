import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  OrganizationRow,
  OwnerEmailPolicy,
  SaasFeatureGatingPage,
  getFeatureToggleBlockReason,
} from "../components/SaasFeatureGatingPage";

const policyMocks = vi.hoisted(() => ({
  enabled: true,
  error: false,
  update: vi.fn(),
  refetch: vi.fn(),
  platformAdmin: false,
}));
vi.mock("@/lib/hook", () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ auth: { user: { platformAdmin: policyMocks.platformAdmin } } }),
}));
vi.mock("../api/featureGatingApi", () => ({
  useClearOrgFeatureOverrideMutation: vi.fn(),
  useGetFeatureCatalogQuery: () => ({}),
  useGetOrgFeatureDetailQuery: vi.fn(),
  useGetOrgFeatureSummariesQuery: () => ({}),
  useSetOrgFeatureMutation: vi.fn(),
  useGetOwnerEmailPolicyQuery: () => ({
    currentData: policyMocks.error ? undefined : { data: { enabled: policyMocks.enabled } },
    isError: policyMocks.error, isFetching: false, refetch: policyMocks.refetch,
  }),
  useUpdateOwnerEmailPolicyMutation: () => [policyMocks.update, { isLoading: false }],
}));

describe("owner email policy", () => {
  beforeEach(() => {
    policyMocks.enabled = true;
    policyMocks.error = false;
    policyMocks.update.mockReset();
    policyMocks.refetch.mockReset();
  });

  it("loads the tenant policy and submits a change", async () => {
    policyMocks.update.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(<OwnerEmailPolicy organizationId="org-1" />);
    const toggle = screen.getByRole("switch", { name: "Email company owner about feature changes" });
    expect(toggle).toHaveAttribute("data-state", "checked");
    fireEvent.click(toggle);
    await waitFor(() => expect(policyMocks.update).toHaveBeenCalledWith({ organizationId: "org-1", enabled: false }));
    expect(screen.getByText(/Admin notifications and other emails are unaffected/)).toBeInTheDocument();
  });

  it("does not allow changes when the policy cannot be loaded", () => {
    policyMocks.error = true;
    render(<OwnerEmailPolicy organizationId="org-1" />);
    expect(screen.getByRole("switch")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(policyMocks.refetch).toHaveBeenCalled();
  });

  it("does not expose the control to a non-platform user", () => {
    render(<SaasFeatureGatingPage />);
    expect(screen.getByText(/only available for Factory1 platform administrators/)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

describe("OrganizationRow", () => {
  it("renders the organization name without exposing its internal id", () => {
    const organizationId = "22222222-2222-4222-8222-222222222222";

    render(
      <table>
        <tbody>
          <OrganizationRow
            organization={{
              organizationId,
              name: "Acme Manufacturing",
              plan: "GROWTH",
              status: "ACTIVE",
              enabledFeatures: [],
            }}
            catalogByKey={new Map()}
            onSelect={vi.fn()}
          />
        </tbody>
      </table>
    );

    expect(screen.getByText("Acme Manufacturing")).toBeInTheDocument();
    expect(screen.queryByText(organizationId)).not.toBeInTheDocument();
  });

  describe("feature dependencies", () => {
    const state = (
      key: string,
      enabled: boolean
    ): {
      key: string;
      enabled: boolean;
      source: "DEFAULT_POLICY";
      overrideReason: null;
      overrideUpdatedAt: null;
    } => ({
      key,
      enabled,
      source: "DEFAULT_POLICY",
      overrideReason: null,
      overrideUpdatedAt: null,
    });

    it("blocks geofencing until self attendance is enabled", () => {
      expect(
        getFeatureToggleBlockReason(
          [
            state("employee_portal_self_attendance", false),
            state("employee_portal_attendance_geofencing", false),
          ],
          "employee_portal_attendance_geofencing",
          true
        )
      ).toBe("Employee Portal Attendance must be enabled first.");
    });

    it("blocks disabling self attendance while geofencing is enabled", () => {
      expect(
        getFeatureToggleBlockReason(
          [
            state("employee_portal_self_attendance", true),
            state("employee_portal_attendance_geofencing", true),
          ],
          "employee_portal_self_attendance",
          false
        )
      ).toBe("Disable Attendance Geofencing first.");
    });
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmployeeTable } from "../components/EmployeeTable";
import { toast } from "sonner";

const mocks = vi.hoisted(() => ({
  user: { id: "user-1", organizationId: "org-1", role: "OWNER" },
  contextual: false,
  visibleColumns: null as string[] | null,
  error: false,
  update: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("@/lib/hook", () => ({
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector({ auth: { user: mocks.user } }),
}));
vi.mock("@/features/partner-saas/runtime/permissions", () => ({
  useRuntimePermissions: () => ({ contextual: mocks.contextual, can: () => true }),
}));
vi.mock("../api/employeeApi", () => ({
  useGetEmployeeTableViewQuery: () => ({
    currentData: mocks.error ? undefined : { visibleColumns: mocks.visibleColumns },
    isError: mocks.error,
    refetch: mocks.refetch,
  }),
  useUpdateEmployeeTableViewMutation: () => [mocks.update, { isLoading: false }],
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const props = {
  employees: [{ id: "employee-1", employeeCode: "E001", name: "Alex", status: "ACTIVE" as const, department: "Assembly" }],
  loading: false,
  onView: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onOffboard: vi.fn(),
  onSort: vi.fn(), selectedIds: [], onToggleSelected: vi.fn(),
};

beforeEach(() => {
  mocks.user.role = "OWNER";
  mocks.contextual = false;
  mocks.visibleColumns = null;
  mocks.error = false;
  mocks.update.mockReset();
  vi.clearAllMocks();
});

describe("employee table columns", () => {
  it("uses the original defaults and saves a changed view for the signed-in user and tenant", async () => {
    mocks.update.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(<EmployeeTable {...props} />);
    expect(screen.getByText("Assembly")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button", { name: "Columns" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Department" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({
      userId: "user-1", organizationId: "org-1",
      visibleColumns: ["select", "employeeCode", "name", "designation", "location", "reportingTo", "salary", "status", "action"],
    }));
  });

  it("honours an empty saved view", () => {
    mocks.visibleColumns = [];
    render(<EmployeeTable {...props} />);
    expect(screen.queryByText("Alex")).not.toBeInTheDocument();
    expect(screen.queryByText("Assembly")).not.toBeInTheDocument();
    expect(screen.queryByText("Select")).not.toBeInTheDocument();
    expect(screen.queryByText("Action")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("columnheader")).toHaveLength(0);
  });

  it("reports failed saves without hiding the existing columns", async () => {
    mocks.update.mockReturnValue({ unwrap: () => Promise.reject(new Error("network")) });
    render(<EmployeeTable {...props} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Columns" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Department" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByText("Assembly")).toBeInTheDocument();
  });

  it("offers a retry on load failure and hides the control for unauthorized users", () => {
    mocks.error = true;
    const { rerender } = render(<EmployeeTable {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry loading columns" }));
    expect(mocks.refetch).toHaveBeenCalled();
    mocks.user.role = "EMPLOYEE";
    rerender(<EmployeeTable {...props} />);
    expect(screen.queryByRole("button", { name: /columns/i })).not.toBeInTheDocument();
  });
});

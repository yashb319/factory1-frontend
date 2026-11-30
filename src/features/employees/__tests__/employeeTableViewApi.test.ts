import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";
import { baseApi } from "@/services/baseApi";
import { employeeApi } from "../api/employeeApi";
import { featureGatingApi } from "@/features/saas-admin/api/featureGatingApi";

describe("table view and email policy API contracts", () => {
  it("sends the confirmed requests and isolates table-view cache entries by user and tenant", async () => {
    const transport = vi.fn()
      .mockResolvedValueOnce({ data: { success: true, message: "", data: { visibleColumns: null } } })
      .mockResolvedValueOnce({ data: { success: true, message: "", data: { visibleColumns: [] } } })
      .mockResolvedValueOnce({ data: { success: true, message: "", data: { enabled: true } } })
      .mockResolvedValue({ data: { success: true, message: "", data: { enabled: false } } });
    const store = configureStore({
      reducer: { auth: () => ({ token: null, generation: 0 }), [baseApi.reducerPath]: baseApi.reducer },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware({
        thunk: { extraArgument: { productRuntime: transport } },
      }).concat(baseApi.middleware),
    });
    const identity = { userId: "user-1", organizationId: "tenant-1" };
    const query = store.dispatch(employeeApi.endpoints.getEmployeeTableView.initiate(identity));
    expect(await query.unwrap()).toEqual({ visibleColumns: null });
    expect(transport.mock.calls[0][0]).toBe("/api/employees/table-view");
    const update = store.dispatch(employeeApi.endpoints.updateEmployeeTableView.initiate({ ...identity, visibleColumns: [] }));
    expect(await update.unwrap()).toEqual({ visibleColumns: [] });
    expect(transport.mock.calls[1][0]).toEqual({
      url: "/api/employees/table-view", method: "PUT", body: { visibleColumns: [] },
    });
    await vi.waitFor(() => expect(employeeApi.endpoints.getEmployeeTableView.select(identity)(store.getState()).data)
      .toEqual({ visibleColumns: [] }));
    expect(employeeApi.endpoints.getEmployeeTableView.select({ ...identity, organizationId: "tenant-2" })(store.getState()).data).toBeUndefined();
    expect(employeeApi.endpoints.getEmployeeTableView.select({ ...identity, userId: "user-2" })(store.getState()).data).toBeUndefined();
    const policy = store.dispatch(featureGatingApi.endpoints.getOwnerEmailPolicy.initiate("tenant-1"));
    await policy.unwrap();
    expect(transport.mock.calls[2][0]).toBe("/api/saas-admin/features/organizations/tenant-1/owner-email-policy");
    const policyUpdate = store.dispatch(featureGatingApi.endpoints.updateOwnerEmailPolicy.initiate({ organizationId: "tenant-1", enabled: false }));
    await policyUpdate.unwrap();
    expect(transport.mock.calls[3][0]).toEqual({
      url: "/api/saas-admin/features/organizations/tenant-1/owner-email-policy", method: "PUT", body: { enabled: false },
    });
    query.unsubscribe();
    policy.unsubscribe();
    store.dispatch(baseApi.util.resetApiState());
  });

  it("accepts the unwrapped response returned by the contextual BFF", async () => {
    const transport = vi.fn()
      .mockResolvedValueOnce({ data: { visibleColumns: ["name"] } })
      .mockResolvedValueOnce({ data: { visibleColumns: [] } });
    const store = configureStore({
      reducer: { auth: () => ({ token: null, generation: 0 }), [baseApi.reducerPath]: baseApi.reducer },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware({
        thunk: { extraArgument: { productRuntime: transport } },
      }).concat(baseApi.middleware),
    });
    const identity = { userId: "user-1", organizationId: "tenant-1" };
    const query = store.dispatch(employeeApi.endpoints.getEmployeeTableView.initiate(identity));
    expect(await query.unwrap()).toEqual({ visibleColumns: ["name"] });
    const update = store.dispatch(employeeApi.endpoints.updateEmployeeTableView.initiate({ ...identity, visibleColumns: [] }));
    expect(await update.unwrap()).toEqual({ visibleColumns: [] });
    query.unsubscribe();
    store.dispatch(baseApi.util.resetApiState());
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppStore } from "@/lib/store";
import { setCredentials } from "../authSlice";
import type { AuthUser } from "../types";
import { CompanySwitcher } from "../components/CompanySwitcher";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.hoisted(() => { process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test"; });
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

const user: AuthUser = {
  id: "owner", name: "Owner", email: "owner@example.test", role: "OWNER", status: "ACTIVE",
  organizationId: "a", organizationStatus: "ACTIVE",
};
const memberships = [
  { organizationId: "a", organizationName: "Company A", role: "OWNER", status: "ACTIVE", organizationStatus: "ACTIVE" },
  { organizationId: "b", organizationName: "Company B", role: "FINANCE", status: "ACTIVE", organizationStatus: "ACTIVE" },
];

beforeEach(() => {
  localStorage.clear();
  mocks.replace.mockReset();
  vi.stubGlobal("navigator", { locks: { request: (_name: string, callback: () => unknown) => Promise.resolve(callback()) } });
});
afterEach(() => vi.unstubAllGlobals());

describe("company switcher", () => {
  it("is absent for a single company", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: memberships.slice(0, 1) }), { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const store = createAppStore();
    store.dispatch(setCredentials({ token: "a-token", user }));
    render(<Provider store={store}><CompanySwitcher /></Provider>);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole("combobox", { name: "Switch company" })).not.toBeInTheDocument();
  });

  it("uses the current token to switch and replaces role and scoped credentials", async () => {
    const fetchMock = vi.fn((request: Request) => {
      if (request.url.endsWith("/switch")) expect(request.headers.get("authorization")).toBe("Bearer a-token");
      const body = request.url.endsWith("/switch")
        ? { token: "b-token", user: { ...user, organizationId: "b", role: "FINANCE" } }
        : { data: memberships };
      return Promise.resolve(new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const store = createAppStore();
    store.dispatch(setCredentials({ token: "a-token", user }));
    render(<Provider store={store}><CompanySwitcher /></Provider>);
    fireEvent.change(await screen.findByRole("combobox", { name: "Switch company" }), { target: { value: "b" } });
    await waitFor(() => expect(store.getState().auth.token).toBe("b-token"));
    expect(store.getState().auth.user?.role).toBe("FINANCE");
    expect(store.getState().auth.user?.organizationId).toBe("b");
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  });
});

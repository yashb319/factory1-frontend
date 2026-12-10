import { readFileSync } from "node:fs";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import { createAppStore } from "@/lib/store";
import { authApi } from "../authApi";
import { setCredentials } from "../authSlice";
import { AcceptMembership } from "../components/AcceptMembership";

const mocks = vi.hoisted(() => ({ token: "", replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
  useSearchParams: () => new URLSearchParams({ token: mocks.token }),
}));

const fixturePath = process.env.FACTORY_MEMBERSHIP_FIXTURE;

describe.skipIf(!fixturePath)("live invitation UI", () => {
  it("accepts an invitation and switches to the invited company", async () => {
    const values = Object.fromEntries(readFileSync(fixturePath!, "utf8").split(/\r?\n/).flatMap((line) => {
      const separator = line.indexOf("=");
      return separator < 0 ? [] : [[line.slice(0, separator), line.slice(separator + 1)]];
    }));
    mocks.token = values.invitationToken;
    vi.stubGlobal("navigator", { locks: { request: (_name: string, callback: () => unknown) => Promise.resolve(callback()) } });
    const store = createAppStore();
    const login = await store.dispatch(authApi.endpoints.login.initiate({ email: values.email, password: values.password })).unwrap();
    store.dispatch(setCredentials(login));
    render(<Provider store={store}><AcceptMembership /></Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    fireEvent.click(await screen.findByRole("button", { name: "Switch to company" }));
    await waitFor(() => expect(store.getState().auth.user?.organizationId === values.invitedOrganizationId).toBe(true));
    expect(store.getState().auth.user?.role).toBe("ADMIN");
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
    vi.unstubAllGlobals();
  });
});

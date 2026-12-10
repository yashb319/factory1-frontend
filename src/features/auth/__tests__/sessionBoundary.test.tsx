import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { AppProviders } from "@/lib/providers";
import { store } from "@/lib/store";
import { AUTH_SESSION_STORAGE_KEY, AUTH_TOKEN_STORAGE_KEY, logout, readStoredSession, setCredentials } from "../authSlice";
import type { AuthUser } from "../types";

vi.mock("@/features/whitelabel/components/BrandingProvider", () => ({
  BrandingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
const user: AuthUser = {
  id: "a", name: "A", email: "a@example.test", role: "OWNER", status: "ACTIVE",
  organizationId: "factory-a", organizationStatus: "ACTIVE",
};
function Draft() {
  const [draft, setDraft] = useState("");
  return <label>Tenant draft<input value={draft} onChange={(event) => setDraft(event.target.value)} /></label>;
}
beforeEach(() => { localStorage.clear(); store.dispatch(setCredentials({ token: "session-a", user })); });
afterEach(() => store.dispatch(logout()));

describe("session-owned component state", () => {
  it("remounts tenant drafts on context/credential replacement and logout", () => {
    render(<AppProviders><Draft /></AppProviders>);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "private draft a" } });
    act(() => { store.dispatch(setCredentials({ token: "session-b", user: { ...user, organizationId: "factory-b" } })); });
    expect(screen.getByRole("textbox")).toHaveValue("");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "private draft b" } });
    act(() => { store.dispatch(logout()); });
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("invalidates caches and identity when another tab replaces the token", () => {
    render(<AppProviders><Draft /></AppProviders>);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "private draft a" } });
    act(() => {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "another-identity");
      window.dispatchEvent(new StorageEvent("storage", {
        key: AUTH_TOKEN_STORAGE_KEY, oldValue: "session-a", newValue: "another-identity",
      }));
    });
    expect(store.getState().auth.token).toBeNull();
    expect(store.getState().auth.user).toBeNull();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("adopts another tab's complete session and discards tenant drafts", () => {
    render(<AppProviders><Draft /></AppProviders>);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "private draft a" } });
    const newSession = { revision: "other-tab", token: "session-b", user: { ...user, organizationId: "factory-b", role: "FINANCE" } };
    const serialized = JSON.stringify(newSession);
    act(() => {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
      window.dispatchEvent(new StorageEvent("storage", { key: AUTH_SESSION_STORAGE_KEY, newValue: serialized }));
    });
    expect(store.getState().auth.token).toBe("session-b");
    expect(store.getState().auth.user).toEqual(newSession.user);
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(readStoredSession()).toEqual(newSession);
  });

  it("does not erase a newer session when a stale tab logs out", () => {
    const newSession = { revision: "other-tab", token: "session-b", user: { ...user, organizationId: "factory-b" } };
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(newSession));
    store.dispatch(logout());
    expect(readStoredSession()).toEqual(newSession);
    expect(store.getState().auth.token).toBe("session-b");
  });

  it("ignores an old token event after the current session was replaced", () => {
    render(<AppProviders><Draft /></AppProviders>);
    act(() => {
      store.dispatch(setCredentials({ token: "session-b", user: { ...user, organizationId: "factory-b" } }));
      window.dispatchEvent(new StorageEvent("storage", {
        key: AUTH_TOKEN_STORAGE_KEY, oldValue: "session-a", newValue: "obsolete-token",
      }));
    });
    expect(store.getState().auth.token).toBe("session-b");
    expect(readStoredSession()?.token).toBe("session-b");
  });

  it("signs out if another tab clears browser storage", () => {
    render(<AppProviders><Draft /></AppProviders>);
    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(store.getState().auth.token).toBeNull();
    expect(readStoredSession()?.token).toBeNull();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppStore } from "@/lib/store";
import { readStoredSession, setCredentials } from "../authSlice";
import { endSession, replaceSession } from "../sessionTransitions";
import type { AuthUser } from "../types";

const user: AuthUser = {
  id: "a", name: "A", email: "a@example.test", role: "OWNER", status: "ACTIVE",
  organizationId: "factory-a", organizationStatus: "ACTIVE",
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("coordinated session transitions", () => {
  it("serializes concurrent switches and rejects stale switches and logouts", async () => {
    let tail: Promise<unknown> = Promise.resolve();
    vi.stubGlobal("navigator", { locks: { request: (_name: string, callback: () => unknown) => {
      const result = tail.then(callback);
      tail = result.catch(() => undefined);
      return result;
    } } });
    const first = createAppStore();
    first.dispatch(setCredentials({ token: "a", user }));
    const second = createAppStore();
    const revision = first.getState().auth.sessionRevision;
    const other = { ...user, organizationId: "factory-b", role: "FINANCE" as const };
    const switchOne = first.dispatch(replaceSession({ token: "b", user: other }, revision, true));
    const switchTwo = second.dispatch(replaceSession({ token: "c", user: { ...user, organizationId: "factory-c" } }, revision, true));
    const staleLogout = second.dispatch(endSession({ revision }));
    expect(await Promise.all([switchOne, switchTwo, staleLogout])).toEqual([true, false, false]);
    expect(readStoredSession()?.token).toBe("b");
    expect(second.getState().auth.user).toEqual(other);
  });

  it("does not switch when browser session locking is unavailable", async () => {
    vi.stubGlobal("navigator", {});
    const store = createAppStore();
    store.dispatch(setCredentials({ token: "a", user }));
    await expect(store.dispatch(replaceSession({ token: "b", user }, store.getState().auth.sessionRevision, true)))
      .rejects.toThrow("secure session coordination");
    expect(readStoredSession()?.token).toBe("a");
  });
});

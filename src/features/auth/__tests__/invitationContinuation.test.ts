import { beforeEach, describe, expect, it } from "vitest";
import { clearPendingInvitation, invitationReturnPath, readPendingInvitation, savePendingInvitation } from "../invitationContinuation";

beforeEach(() => sessionStorage.clear());

describe("invitation continuation", () => {
  it("persists an employee invitation without putting its token in the return path", () => {
    savePendingInvitation({ token: "private-token", employee: true });
    expect(invitationReturnPath("/accept-membership")).toBe("/accept-membership");
    expect(readPendingInvitation()).toEqual({ token: "private-token", employee: true });
    expect(invitationReturnPath("https://example.test/accept-membership")).toBeUndefined();
    expect(invitationReturnPath("//example.test")).toBeUndefined();
    clearPendingInvitation();
    expect(invitationReturnPath("/accept-membership")).toBeUndefined();
  });
});

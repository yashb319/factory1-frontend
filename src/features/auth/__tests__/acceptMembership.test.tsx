import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAppStore } from "@/lib/store";
import { readPendingInvitation } from "../invitationContinuation";
import { AcceptMembership } from "../components/AcceptMembership";

const mocks = vi.hoisted(() => ({ token: "invitation-secret", push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams({ token: mocks.token }),
}));
vi.mock("../membershipApi", () => ({
  useAcceptMembershipMutation: () => [vi.fn(), { isLoading: false }],
  useSwitchMembershipMutation: () => [vi.fn(), { isLoading: false }],
}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  mocks.push.mockClear();
});

describe("company invitation continuation", () => {
  it("keeps the invitation in the current tab and removes it from the login destination", () => {
    render(<Provider store={createAppStore()}><AcceptMembership /></Provider>);
    expect(readPendingInvitation()).toEqual({ token: "invitation-secret", employee: false });
    expect(window.location.pathname).toBe("/accept-membership");
    expect(window.location.search).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Sign in to continue" }));
    expect(mocks.push).toHaveBeenCalledWith("/login?next=%2Faccept-membership");
  });
});

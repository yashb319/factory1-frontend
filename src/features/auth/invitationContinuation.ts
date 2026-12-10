const PENDING_INVITATION_KEY = "factory1_pending_membership_invitation";

export type PendingInvitation = { token: string; employee: boolean };

export function savePendingInvitation(invitation: PendingInvitation) {
  sessionStorage.setItem(PENDING_INVITATION_KEY, JSON.stringify(invitation));
}

export function readPendingInvitation(): PendingInvitation | null {
  const raw = sessionStorage.getItem(PENDING_INVITATION_KEY);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value === "object" && value !== null && "token" in value &&
        typeof value.token === "string" && value.token.length > 0 && value.token.length <= 2048 &&
        "employee" in value && typeof value.employee === "boolean") {
      return { token: value.token, employee: value.employee };
    }
  } catch {
    // Invalid persisted data cannot be used as an invitation.
  }
  return null;
}

export function clearPendingInvitation() {
  sessionStorage.removeItem(PENDING_INVITATION_KEY);
}

export function invitationReturnPath(next: string | null): string | undefined {
  return next === "/accept-membership" && readPendingInvitation() ? next : undefined;
}

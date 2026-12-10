"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/lib/hook";
import { getErrorMessage } from "@/lib/apiError";
import { useAcceptMembershipMutation, useSwitchMembershipMutation } from "../membershipApi";
import { clearPendingInvitation, readPendingInvitation, savePendingInvitation } from "../invitationContinuation";
import { endSession, replaceSession } from "../sessionTransitions";

export function AcceptMembership() {
  const params = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.user);
  const revision = useAppSelector((state) => state.auth.sessionRevision);
  const [accept, { isLoading }] = useAcceptMembershipMutation();
  const [switchCompany, switchState] = useSwitchMembershipMutation();
  const [error, setError] = useState("");
  const [acceptedOrganization, setAcceptedOrganization] = useState<string | null>(null);
  const linkToken = params.get("token");

  useEffect(() => {
    if (linkToken && linkToken.length <= 2048) {
      savePendingInvitation({ token: linkToken, employee: false });
      window.history.replaceState(window.history.state, "", "/accept-membership");
    }
  }, [linkToken]);

  function invitation() {
    if (linkToken && linkToken.length <= 2048) return { token: linkToken, employee: false };
    return readPendingInvitation();
  }

  function continueToLogin() {
    const pending = invitation();
    if (!pending) {
      setError("This invitation link is missing or invalid.");
      return;
    }
    savePendingInvitation(pending);
    router.push("/login?next=%2Faccept-membership");
  }

  async function switchAccount() {
    const pending = invitation();
    if (!pending) {
      setError("This invitation link is missing or invalid.");
      return;
    }
    savePendingInvitation(pending);
    if (await dispatch(endSession())) router.replace("/login?next=%2Faccept-membership");
    else setError("Your session changed in another tab. Please try again.");
  }

  async function submit() {
    const pending = invitation();
    if (!pending) {
      setError("This invitation link is missing or invalid.");
      return;
    }
    try {
      const response = await accept(pending).unwrap();
      clearPendingInvitation();
      setAcceptedOrganization(response.data.organizationId);
    } catch (caught) {
      setError(getErrorMessage(caught, "Could not accept this invitation."));
    }
  }

  async function openCompany() {
    if (!acceptedOrganization || !user) return;
    setError("");
    try {
      const response = await switchCompany(acceptedOrganization).unwrap();
      if (response.user.organizationId !== acceptedOrganization || response.user.id !== user.id) {
        throw new Error("The server returned an unexpected company session.");
      }
      if (!await dispatch(replaceSession(response, revision, true))) {
        setError("Your session changed in another tab. Please try again.");
        return;
      }
      router.replace("/dashboard");
    } catch (caught) {
      setError(getErrorMessage(caught, "Could not switch company."));
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md space-y-4 rounded-2xl border bg-white p-8">
        <h1 className="text-xl font-semibold">Company invitation</h1>
        {acceptedOrganization ? (
          <><p>Your invitation has been accepted.</p><Button disabled={switchState.isLoading} onClick={() => void openCompany()}>Switch to company</Button><Link className="block text-blue-600" href="/dashboard">Stay in current company</Link></>
        ) : token && user ? (
          <><p>Signed in as {user.email}. The invitation must match this account.</p><Button disabled={isLoading} onClick={() => void submit()}>{isLoading ? "Accepting..." : "Accept invitation"}</Button><Button variant="outline" onClick={() => void switchAccount()}>Sign in with another account</Button></>
        ) : (
          <><p>Sign in with the email address that received this invitation.</p><Button onClick={continueToLogin}>Sign in to continue</Button></>
        )}
        {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      </div>
    </main>
  );
}

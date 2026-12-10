"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/lib/hook";
import { getErrorMessage } from "@/lib/apiError";
import { replaceSession } from "../sessionTransitions";
import { useGetMembershipsQuery, useSwitchMembershipMutation } from "../membershipApi";

export function CompanySwitcher() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const revision = useAppSelector((state) => state.auth.sessionRevision);
  const { data: memberships, isError, refetch } = useGetMembershipsQuery();
  const [switchCompany, { isLoading }] = useSwitchMembershipMutation();
  const [error, setError] = useState("");
  const available = memberships?.filter((item) => item.status === "ACTIVE" &&
    (item.organizationStatus === "ACTIVE" || item.organizationId === user?.organizationId)) ?? [];
  if (isError) return <button type="button" className="text-xs text-red-600" onClick={() => void refetch()}>Companies unavailable. Retry</button>;
  if (available.length < 2) return null;

  async function change(organizationId: string) {
    if (!user || organizationId === user.organizationId) return;
    setError("");
    try {
      const response = await switchCompany(organizationId).unwrap();
      if (response.user.organizationId !== organizationId || response.user.id !== user.id) {
        throw new Error("The server returned an unexpected company session.");
      }
      if (!await dispatch(replaceSession(response, revision, true))) {
        setError("Your session changed in another tab. Please try again.");
        return;
      }
      router.replace("/dashboard");
      toast.success("Company switched");
    } catch (caught) {
      setError(getErrorMessage(caught, "Could not switch company."));
    }
  }
  return (
    <div className="min-w-0">
      <label className="sr-only" htmlFor="company-switcher">Switch company</label>
      <select id="company-switcher" aria-label="Switch company" value={user?.organizationId ?? ""} disabled={isLoading}
        onChange={(event) => void change(event.target.value)} className="max-w-40 rounded-md border bg-white px-2 py-1 text-xs">
        {available.map((item) => <option key={item.organizationId} value={item.organizationId} disabled={item.organizationStatus !== "ACTIVE"}>{item.organizationName}</option>)}
      </select>
      {error ? <p role="alert" className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

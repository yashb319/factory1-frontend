"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/apiError";
import { useAppSelector } from "@/lib/hook";
import { useInviteMembershipMutation, type MembershipRole } from "../membershipApi";

export function InviteCompanyMember() {
  const user = useAppSelector((state) => state.auth.user);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MembershipRole>("EMPLOYEE");
  const [invite, { isLoading }] = useInviteMembershipMutation();
  if (user?.role !== "OWNER" && user?.role !== "ADMIN") return null;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await invite({ email: email.trim().toLowerCase(), role }).unwrap();
      setEmail("");
      toast.success("Invitation sent");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not send invitation."));
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3 rounded-lg border bg-white p-5">
      <h2 className="text-base font-semibold">Invite to this company</h2>
      <p className="text-sm text-slate-500">The recipient must accept using the invited email address.</p>
      <label className="block text-sm">Email<Input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label className="block text-sm">Role
        <select className="block h-9 w-full rounded-lg border bg-white px-3" value={role} onChange={(event) => setRole(event.target.value as MembershipRole)}>
          {(["EMPLOYEE", "FINANCE", "MANAGEMENT", "ADMIN", ...(user.role === "OWNER" ? ["OWNER"] : [])] as MembershipRole[]).map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <Button type="submit" disabled={isLoading}>{isLoading ? "Sending..." : "Send invitation"}</Button>
    </form>
  );
}

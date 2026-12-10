import { Suspense } from "react";
import { AcceptMembership } from "@/features/auth/components/AcceptMembership";

export default function Page() {
  return <Suspense fallback={<div className="min-h-screen bg-slate-50" />}><AcceptMembership /></Suspense>;
}

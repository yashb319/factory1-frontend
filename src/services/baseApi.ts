import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { toast } from "sonner";
import { adoptSession, readStoredSession } from "@/features/auth/authSlice";
import { endSession } from "@/features/auth/sessionTransitions";
import type { AppDispatch, RootState } from "@/lib/store";
import { productionLoginPath } from "@/lib/productionOrderLink";
import { isContextTransport } from "./contextTransport";

const publicEndpoints = new Set([
  "login",
  "signupOrganization",
  "sandboxSignup",
  "sendSignupOtp",
  "sendLoginOtp",
  "sendForgotPasswordOtp",
  "resetPassword",
  "activateEmployee",
  "submitEarlyRegistrationQuestionnaire",
  "accessPublicPayslip",
  "submitHealthCheck",
  "getHealthCheckResult",
  "getPublicWhitelabelBranding",
  "validatePublicPartnerCode",
  "getOrganizationPlanOptions",
  "getOrganizationPlanOffers",
]);

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,

  prepareHeaders: (headers, { endpoint, getState }) => {
    if (publicEndpoints.has(endpoint)) {
      headers.delete("Authorization");
      return headers;
    }

    const token = (getState() as RootState).auth.token;

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return headers;
  },
});

const baseQueryWithAuthRedirect: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  if (isContextTransport(api.extra)) return api.extra.productRuntime(args, api);
  const stored = readStoredSession();
  const currentAuth = (api.getState() as RootState).auth;
  if (stored && stored.revision !== currentAuth.sessionRevision) {
    api.dispatch(adoptSession(stored));
    return { error: { status: "CUSTOM_ERROR", error: "Session changed. Retry the request." } };
  }
  const generation = (api.getState() as RootState).auth.generation;
  const result = await rawBaseQuery(args, api, extraOptions);
  const latest = readStoredSession();
  if (latest && latest.revision !== (api.getState() as RootState).auth.sessionRevision) {
    api.dispatch(adoptSession(latest));
    return { error: { status: "CUSTOM_ERROR", error: "Session changed. Discarded the previous session response." } };
  }
  if (generation !== (api.getState() as RootState).auth.generation) {
    return { error: { status: "CUSTOM_ERROR", error: "Session changed. Discarded the previous session response." } };
  }

  if (result.error?.status === 401 && !publicEndpoints.has(api.endpoint)) {
    const ended = await (api.dispatch as AppDispatch)(endSession({ revision: currentAuth.sessionRevision }));

    if (ended && typeof window !== "undefined") {
      window.location.assign(productionLoginPath(window.location.pathname + window.location.search));
    }
  }

  if (result.error?.status === 403 && isPendingApprovalError(result.error)) {
    if (typeof window !== "undefined") {
      window.location.assign("/registration-pending");
    }
  }

  if (result.error?.status === 403 && isFeatureDisabledError(result.error)) {
    toast.error("This feature is not enabled for your organization", {
      description:
        "Reach out to your organization owner or Factory1 support to enable it.",
    });
  }

  return result;
};

export function isFeatureDisabledError(error: FetchBaseQueryError) {
  const data = error.data;

  if (!data || typeof data !== "object") {
    return false;
  }

  if ("code" in data && data.code === "FEATURE_DISABLED") {
    return true;
  }

  return (
    "message" in data &&
    typeof data.message === "string" &&
    data.message.includes("FEATURE_DISABLED")
  );
}

function isPendingApprovalError(error: FetchBaseQueryError) {
  const data = error.data;

  if (!data || typeof data !== "object") {
    return false;
  }

  return "message" in data && data.message === "ORGANIZATION_PENDING_APPROVAL";
}

export const baseApi = createApi({
  reducerPath: "baseApi",

  baseQuery: baseQueryWithAuthRedirect,

  tagTypes: [
    "Auth",
    "User",
    "Organization",
    "OrganizationSettings",
    "Employee",
    "Attendance",
    "Leave",
    "Payroll",
    "Inventory",
    "StockMovement",
    "Supplier",
    "Vendor",
    "Customer",
    "Products",
    "ProductCostingPolicy",
    "ProductCosting",
    "ProductProfitability",
    "ProfitRecommendations",
    "MarketIntelligence",
    "Billing",
    "Accounting",
    "ImportExport",
    "Dashboard",
    "SaasAdmin",
    "LoadTesting",
    "Production",
    "FeatureGating",
    "Whitelabel",
    "WhitelabelPartner",
    "PartnerSaas",
    "PayslipTemplate",
    "Payslip",
    "OrgIntelligence",
    "HealthCheckLead",
    "AiConversation",
    "AiQuickQuestion",
  ],

  endpoints: () => ({}),
});

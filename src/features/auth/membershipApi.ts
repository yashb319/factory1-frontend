import { baseApi } from "@/services/baseApi";
import type { AuthResponse, OrganizationStatus, UserRole } from "./types";

export type MembershipRole = Extract<UserRole, "OWNER" | "ADMIN" | "MANAGEMENT" | "FINANCE" | "EMPLOYEE">;
export type Membership = {
  organizationId: string;
  organizationName: string;
  role: MembershipRole;
  status: string;
  organizationStatus: OrganizationStatus;
};
type Response<T> = { success: boolean; message: string; data: T };

export const membershipApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMemberships: builder.query<Membership[], void>({
      query: () => "/api/memberships",
      transformResponse: (response: Response<Membership[]>) => response.data,
      providesTags: ["Auth"],
    }),
    switchMembership: builder.mutation<AuthResponse, string>({
      query: (organizationId) => ({
        url: "/api/memberships/switch", method: "POST", body: { organizationId },
      }),
    }),
    inviteMembership: builder.mutation<Response<null>, { email: string; role: MembershipRole }>({
      query: (body) => ({ url: "/api/memberships/invitations", method: "POST", body }),
    }),
    acceptMembership: builder.mutation<Response<{ organizationId: string; role: MembershipRole }>, { token: string; employee: boolean }>({
      query: ({ token, employee }) => ({
        url: employee ? "/api/memberships/employee-invitations/accept" : "/api/memberships/invitations/accept",
        method: "POST",
        body: { token },
      }),
      invalidatesTags: ["Auth"],
    }),
  }),
});

export const { useGetMembershipsQuery, useSwitchMembershipMutation, useInviteMembershipMutation, useAcceptMembershipMutation } = membershipApi;

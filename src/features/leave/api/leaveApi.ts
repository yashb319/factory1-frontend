import { baseApi } from "@/services/baseApi";
import type {
  ApiResponse,
  CreateLeaveRequest,
  LeaveBalanceResponse,
  LeaveListParams,
  LeaveRequestResponse,
  LeaveTypeRequest,
  LeaveTypeResponse,
  LeaveTypeDeleteResponse,
  PageResponse,
  HolidayRequest,
  HolidayResponse,
  LeaveCalendarEntry,
  LeaveRequestCommentResponse,
  LeavePolicy,
  LeavePolicyRequest,
  LeaveCalendarImportRequest,
  LeaveCalendarImportPreviewResponse,
  LeaveCalendarImportResult,
} from "../types/leave.types";

export const leaveApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLeaveTypes: builder.query<LeaveTypeResponse[], { activeOnly?: boolean } | void>({
      query: (params) => ({
        url: "/api/leave/types",
        method: "GET",
        params: { activeOnly: params?.activeOnly ?? true },
      }),
      providesTags: ["Leave"],
    }),
    createLeaveType: builder.mutation<LeaveTypeResponse, LeaveTypeRequest>({
      query: (body) => ({ url: "/api/leave/types", method: "POST", body }),
      transformResponse: (response: ApiResponse<LeaveTypeResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    updateLeaveType: builder.mutation<LeaveTypeResponse, { id: string; body: LeaveTypeRequest }>({
      query: ({ id, body }) => ({ url: `/api/leave/types/${id}`, method: "PUT", body }),
      invalidatesTags: ["Leave"],
    }),
    deleteLeaveType: builder.mutation<LeaveTypeDeleteResponse, string>({
      query: (id) => ({ url: `/api/leave/types/${id}`, method: "DELETE" }),
      transformResponse: (response: ApiResponse<LeaveTypeDeleteResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    getLeaveBalances: builder.query<LeaveBalanceResponse[], number>({
      query: (year) => ({ url: "/api/leave/balances", method: "GET", params: { year } }),
      providesTags: ["Leave"],
    }),
    createLeaveRequest: builder.mutation<LeaveRequestResponse, CreateLeaveRequest>({
      query: (body) => ({ url: "/api/leave/requests", method: "POST", body }),
      transformResponse: (response: ApiResponse<LeaveRequestResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    getLeaveRequests: builder.query<PageResponse<LeaveRequestResponse>, LeaveListParams | void>({
      query: (params) => ({
        url: "/api/leave/requests",
        method: "GET",
        params: { page: params?.page ?? 0, size: params?.size ?? 20 },
      }),
      providesTags: ["Leave"],
    }),
    getPendingLeaveRequests: builder.query<PageResponse<LeaveRequestResponse>, LeaveListParams | void>({
      query: (params) => ({
        url: "/api/leave/requests/pending",
        method: "GET",
        params: { page: params?.page ?? 0, size: params?.size ?? 20 },
      }),
      providesTags: ["Leave"],
    }),
    getLeaveRequest: builder.query<LeaveRequestResponse, string>({
      query: (id) => `/api/leave/requests/${id}`,
      providesTags: ["Leave"],
    }),
    approveLeaveRequest: builder.mutation<LeaveRequestResponse, { id: string; comment: string }>({
      query: ({ id, comment }) => ({ url: `/api/leave/requests/${id}/approve`, method: "POST", body: { comment } }),
      transformResponse: (response: ApiResponse<LeaveRequestResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    rejectLeaveRequest: builder.mutation<LeaveRequestResponse, { id: string; comment: string }>({
      query: ({ id, comment }) => ({ url: `/api/leave/requests/${id}/reject`, method: "POST", body: { comment } }),
      transformResponse: (response: ApiResponse<LeaveRequestResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    cancelLeaveRequest: builder.mutation<LeaveRequestResponse, string>({
      query: (id) => ({ url: `/api/leave/requests/${id}/cancel`, method: "POST" }),
      transformResponse: (response: ApiResponse<LeaveRequestResponse>) => response.data,
      invalidatesTags: ["Leave"],
    }),
    getLeaveRequestComments: builder.query<LeaveRequestCommentResponse[], string>({
      query: (id) => `/api/leave/requests/${id}/comments`,
      providesTags: ["Leave"],
    }),
    requestLeaveClarification: builder.mutation<LeaveRequestResponse, { id: string; comment: string }>({
      query: ({ id, comment }) => ({ url: `/api/leave/requests/${id}/clarification`, method: "POST", body: { comment } }),
      invalidatesTags: ["Leave"],
    }),
    getLeaveCalendar: builder.query<LeaveCalendarEntry[], { from?: string; to?: string } | void>({
      query: (params) => ({
        url: "/api/leave/calendar",
        method: "GET",
        params: { from: params?.from, to: params?.to },
      }),
      providesTags: ["Leave"],
    }),
    getHolidays: builder.query<HolidayResponse[], { from?: string; to?: string } | void>({
      query: (params) => ({
        url: "/api/leave/holidays",
        method: "GET",
        params: { from: params?.from, to: params?.to },
      }),
      providesTags: ["Leave"],
    }),
    createHoliday: builder.mutation<HolidayResponse, HolidayRequest>({
      query: (body) => ({ url: "/api/leave/holidays", method: "POST", body }),
      transformResponse: (response: ApiResponse<HolidayResponse>) => response.data,
      invalidatesTags: ["Leave", "Attendance"],
    }),
    deleteHoliday: builder.mutation<void, string>({
      query: (id) => ({ url: `/api/leave/holidays/${id}`, method: "DELETE" }),
      invalidatesTags: ["Leave", "Attendance"],
    }),
    getLeavePolicy: builder.query<LeavePolicy, void>({
      query: () => "/api/leave/policy",
      providesTags: ["Leave"],
    }),
    updateLeavePolicy: builder.mutation<LeavePolicy, LeavePolicyRequest>({
      query: (body) => ({
        url: "/api/leave/policy",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Leave"],
    }),
    previewLeaveCalendarImport: builder.mutation<
      LeaveCalendarImportPreviewResponse,
      LeaveCalendarImportRequest
    >({
      query: (body) => ({
        url: "/api/leave/calendar/import/preview",
        method: "POST",
        body,
      }),
    }),
    importLeaveCalendar: builder.mutation<
      LeaveCalendarImportResult,
      LeaveCalendarImportRequest
    >({
      query: (body) => ({
        url: "/api/leave/calendar/import",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiResponse<LeaveCalendarImportResult>) =>
        response.data,
      invalidatesTags: ["Leave", "Attendance"],
    }),
  }),
});

export const {
  useGetLeaveTypesQuery,
  useCreateLeaveTypeMutation,
  useUpdateLeaveTypeMutation,
  useDeleteLeaveTypeMutation,
  useGetLeaveBalancesQuery,
  useCreateLeaveRequestMutation,
  useGetLeaveRequestsQuery,
  useGetPendingLeaveRequestsQuery,
  useGetLeaveRequestQuery,
  useApproveLeaveRequestMutation,
  useRejectLeaveRequestMutation,
  useCancelLeaveRequestMutation,
  useGetLeaveRequestCommentsQuery,
  useRequestLeaveClarificationMutation,
  useGetLeaveCalendarQuery,
  useGetHolidaysQuery,
  useCreateHolidayMutation,
  useDeleteHolidayMutation,
  useGetLeavePolicyQuery,
  useUpdateLeavePolicyMutation,
  usePreviewLeaveCalendarImportMutation,
  useImportLeaveCalendarMutation,
} = leaveApi;

import { baseApi } from "@/services/baseApi";
import {
  ApiResponse,
  CreateEmployeeRequest,
  Employee,
  EmployeeListParams,
  PageResponse,
  UpdateEmployeeRequest,
  EmployeeImportPreviewResponse,
  EmployeeImportResult,
  EmployeeImportRequest,
  EmployeeInvitationResult,
  EmployeeStatutoryProfileRequest,
  EmployeeStatutoryProfileResponse,
  EmployeeOffboardingRequest,
  EmployeeOffboardingResponse,
} from "../types/employee.types";

function offboardingResponse(
  response: ApiResponse<EmployeeOffboardingResponse> | EmployeeOffboardingResponse
) {
  return "data" in response ? response.data : response;
}

function tableViewResponse(
  response: ApiResponse<{ visibleColumns: string[] | null }> | { visibleColumns: string[] | null }
) {
  return "data" in response ? response.data : response;
}

export const employeeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEmployeeTableView: builder.query<
      { visibleColumns: string[] | null },
      { userId: string; organizationId: string }
    >({
      query: () => "/api/employees/table-view",
      transformResponse: tableViewResponse,
    }),

    updateEmployeeTableView: builder.mutation<
      { visibleColumns: string[] | null },
      { userId: string; organizationId: string; visibleColumns: string[] }
    >({
      query: ({ visibleColumns }) => ({
        url: "/api/employees/table-view",
        method: "PUT",
        body: { visibleColumns },
      }),
      transformResponse: tableViewResponse,
      async onQueryStarted({ userId, organizationId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(employeeApi.util.updateQueryData("getEmployeeTableView", { userId, organizationId }, () => data));
        } catch {
          // The caller reports the failure and leaves the saved layout unchanged.
        }
      },
    }),
    getEmployees: builder.query<PageResponse<Employee>, EmployeeListParams | void>({
  query: (params) => ({
    url: "/api/employees",
    method: "GET",
    params: {
      page: params?.page ?? 0,
      size: params?.size ?? 10,
      sortBy: params?.sortBy ?? "createdAt",
      sortDirection: (params?.sortDirection ?? "desc").toUpperCase(),
      keyword: params?.search || undefined,
      department: params?.department || undefined,
      status:
        !params?.status || params.status === "ALL"
          ? undefined
          : params.status,
      salaryType:
        !params?.salaryType || params.salaryType === "ALL"
          ? undefined
          : params.salaryType,
    },
  }),
  providesTags: ["Employee"],
}),

    getEmployeeDesignations: builder.query<string[], void>({
      query: () => ({
        url: "/api/employees/designations",
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<string[]> | string[]) =>
        Array.isArray(response) ? response : response.data,
      providesTags: ["Employee"],
    }),
    getNextEmployeeCode: builder.query<string, void>({
      query: () => "/api/employees/next-code",
      transformResponse: (response: { nextCode: string }) => response.nextCode,
      providesTags: ["Employee"],
    }),

    getEmployeeById: builder.query<Employee, string>({
      query: (id) => ({
        url: `/api/employees/${id}`,
        method: "GET",
      }),
      transformResponse: (response: ApiResponse<Employee>) => response.data,
      providesTags: (_result, _error, id) => [{ type: "Employee", id }],
    }),

    createEmployee: builder.mutation<Employee, CreateEmployeeRequest>({
      query: (body) => ({
        url: "/api/employees",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiResponse<Employee>) => response.data,
      invalidatesTags: ["Employee"],
    }),

    updateEmployee: builder.mutation<
      Employee,
      { id: string; body: UpdateEmployeeRequest }
    >({
      query: ({ id, body }) => ({
        url: `/api/employees/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response: ApiResponse<Employee>) => response.data,
      invalidatesTags: (_result, _error, { id }) => [
        "Employee",
        { type: "Employee", id },
      ],
    }),

    deleteEmployee: builder.mutation<void, string>({
      query: (id) => ({
        url: `/api/employees/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Employee"],
    }),

    previewEmployeeImport: builder.mutation<
      EmployeeImportPreviewResponse,
      EmployeeImportRequest
    >({
      query: (body) => ({
        url: "/api/employees/import/preview",
        method: "POST",
        body,
      }),
    }),

    importEmployees: builder.mutation<EmployeeImportResult, EmployeeImportRequest>({
      query: (body) => ({
        url: "/api/employees/import",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiResponse<EmployeeImportResult>) =>
        response.data,
      invalidatesTags: ["Employee"],
    }),

    inviteEmployees: builder.mutation<
      EmployeeInvitationResult,
      { employeeIds: string[] }
    >({
      query: (body) => ({
        url: "/api/employees/invitations",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Employee"],
    }),

    getMyEmployee: builder.query<Employee, void>({
      query: () => ({ url: "/api/employees/me", method: "GET" }),
      transformResponse: (response: ApiResponse<Employee> | Employee) =>
        "data" in response ? response.data : response,
      providesTags: ["Employee"],
    }),

    getEmployeeStatutoryProfile: builder.query<
      EmployeeStatutoryProfileResponse,
      string
    >({
      query: (id) => `/api/employees/${id}/statutory-profile`,
      transformResponse: (
        response: ApiResponse<EmployeeStatutoryProfileResponse>
      ) => response.data,
      providesTags: (_result, _error, id) => [
        { type: "Employee", id: `${id}-statutory` },
      ],
    }),

    createEmployeeStatutoryProfile: builder.mutation<
      EmployeeStatutoryProfileResponse,
      { employeeId: string; body: EmployeeStatutoryProfileRequest }
    >({
      query: ({ employeeId, body }) => ({
        url: `/api/employees/${employeeId}/statutory-profile`,
        method: "POST",
        body,
      }),
      transformResponse: (
        response: ApiResponse<EmployeeStatutoryProfileResponse>
      ) => response.data,
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: "Employee", id: `${employeeId}-statutory` },
      ],
    }),

    updateEmployeeStatutoryProfile: builder.mutation<
      EmployeeStatutoryProfileResponse,
      { employeeId: string; body: EmployeeStatutoryProfileRequest }
    >({
      query: ({ employeeId, body }) => ({
        url: `/api/employees/${employeeId}/statutory-profile`,
        method: "PUT",
        body,
      }),
      transformResponse: (
        response: ApiResponse<EmployeeStatutoryProfileResponse>
      ) => response.data,
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: "Employee", id: `${employeeId}-statutory` },
      ],
    }),

    getEmployeeOffboarding: builder.query<EmployeeOffboardingResponse, string>({
      query: (employeeId) => `/api/employees/${employeeId}/offboarding`,
      transformResponse: offboardingResponse,
      providesTags: (_result, _error, employeeId) => [
        { type: "Employee", id: `${employeeId}-offboarding` },
      ],
    }),

    previewEmployeeOffboarding: builder.mutation<
      EmployeeOffboardingResponse,
      { employeeId: string; body: EmployeeOffboardingRequest }
    >({
      query: ({ employeeId, body }) => ({
        url: `/api/employees/${employeeId}/offboarding/preview`,
        method: "POST",
        body,
      }),
      transformResponse: offboardingResponse,
    }),

    confirmEmployeeOffboarding: builder.mutation<
      EmployeeOffboardingResponse,
      { employeeId: string; body: EmployeeOffboardingRequest }
    >({
      query: ({ employeeId, body }) => ({
        url: `/api/employees/${employeeId}/offboarding`,
        method: "POST",
        body,
      }),
      transformResponse: offboardingResponse,
      invalidatesTags: (_result, _error, { employeeId }) => [
        "Employee",
        "Payroll",
        "Leave",
        { type: "Employee", id: `${employeeId}-offboarding` },
      ],
    }),

    cancelEmployeeOffboarding: builder.mutation<
      EmployeeOffboardingResponse,
      { employeeId: string; reason?: string }
    >({
      query: ({ employeeId, reason }) => ({
        url: `/api/employees/${employeeId}/offboarding/cancel`,
        method: "POST",
        body: { reason },
      }),
      transformResponse: offboardingResponse,
      invalidatesTags: (_result, _error, { employeeId }) => [
        "Employee",
        "Payroll",
        "Leave",
        { type: "Employee", id: `${employeeId}-offboarding` },
      ],
    }),
  }),
});

export const {
  useGetEmployeeTableViewQuery,
  useUpdateEmployeeTableViewMutation,
  useGetEmployeesQuery,
  useGetEmployeeDesignationsQuery,
  useGetNextEmployeeCodeQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
  usePreviewEmployeeImportMutation,
  useImportEmployeesMutation,
  useInviteEmployeesMutation,
  useGetMyEmployeeQuery,
  useGetEmployeeStatutoryProfileQuery,
  useCreateEmployeeStatutoryProfileMutation,
  useUpdateEmployeeStatutoryProfileMutation,
  useGetEmployeeOffboardingQuery,
  usePreviewEmployeeOffboardingMutation,
  useConfirmEmployeeOffboardingMutation,
  useCancelEmployeeOffboardingMutation,
} = employeeApi;
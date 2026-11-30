export type AllocationPeriod = "MONTHLY" | "FORTNIGHT" | "YEARLY";
export type LeaveRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | "NEEDS_CLARIFICATION";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface LeaveTypeResponse {
  id: string;
  code: string;
  name: string;
  allocationPeriod: AllocationPeriod;
  allocationDays: number;
  paid: boolean;
  active: boolean;
  carryForward: boolean;
  maxCarryForwardDays: number;
  expiryMonths: number;
}

export interface LeaveTypeRequest {
  code: string;
  name: string;
  allocationPeriod: AllocationPeriod;
  allocationDays: number;
  paid: boolean;
  active: boolean;
  carryForward: boolean;
  maxCarryForwardDays: number;
  expiryMonths: number;
}

export interface LeaveTypeDeleteResponse {
  deleted: boolean;
  message: string;
  leaveType: LeaveTypeResponse | null;
}

export interface LeaveBalanceResponse {
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  balanceYear: number;
  allocatedDays: number;
  carryForwardDays: number;
  usedDays: number;
  pendingDays: number;
  availableDays: number;
}

export interface LeaveRequestResponse {
  id: string;
  employeeId: string;
  employeeName?: string | null;
  leaveTypeId: string;
  leaveTypeCode: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveRequestStatus;
  approverId?: string | null;
  decisionAt?: string | null;
  decisionComment?: string | null;
}

export interface CreateLeaveRequest {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface LeaveRequestCommentResponse {
  id: string;
  type: string;
  authorRole: string;
  authorName: string | null;
  body: string;
  createdAt: string;
}

export interface LeaveListParams {
  page?: number;
  size?: number;
}

export interface LeaveCalendarEntry {
  date: string;
  kind: string;
  label: string;
  paid: boolean;
  employeeId?: string | null;
  status?: LeaveRequestStatus | null;
}

export interface HolidayResponse {
  id: string;
  holidayDate: string;
  name: string;
  paid: boolean;
  type: "HOLIDAY" | "WEEKLY_OFF";
}

export interface HolidayRequest {
  holidayDate: string;
  name: string;
  paid: boolean;
}

export interface LeavePolicyGrant {
  dayOfMonth: number;
  days: number;
}

export interface LeavePolicyType {
  leaveTypeCode: string;
  monthlyGrantDays?: number;
  grants?: LeavePolicyGrant[];
  annualGrantDays?: number;
  annualGrantMonth?: number;
  annualGrantDay?: number;
}

export interface LeavePolicyRequest {
  leaveTypes: LeavePolicyType[];
  carryForwardCapDays: number;
  availableBalanceCapDays: number;
}

export interface LeavePolicy extends LeavePolicyRequest {
  effectiveFrom: string;
}

export interface LeaveCalendarImportRequest {
  from: string;
  to: string;
  holidays: Array<{ date: string; name: string; paid: boolean }>;
  weeklyOffs: string[];
}

export interface LeaveCalendarImportPreviewEntry {
  date: string;
  name: string;
  paid: boolean;
  type: "HOLIDAY" | "WEEKLY_OFF";
  valid: boolean;
  errors: string[];
}

export interface LeaveCalendarImportPreviewResponse {
  from: string;
  to: string;
  totalEntries: number;
  validEntries: number;
  invalidEntries: number;
  errors: string[];
  entries: LeaveCalendarImportPreviewEntry[];
}

export interface LeaveCalendarImportResultEntry {
  id: string;
  date: string;
  name: string;
  paid: boolean;
  type: "HOLIDAY" | "WEEKLY_OFF";
}

export interface LeaveCalendarImportResult {
  from: string;
  to: string;
  createdEntries: number;
  updatedEntries: number;
  removedImportedEntries: number;
  entries: LeaveCalendarImportResultEntry[];
}

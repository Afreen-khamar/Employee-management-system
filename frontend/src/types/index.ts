export type EmployeeStatus = 'active' | 'inactive' | 'left';

export interface Employee {
  /** Internal record ID (maps to SQLite PRIMARY KEY in backend) */
  id: string;
  /** Auto-generated public employee code in EMP-0001 format */
  employeeCode: string;
  fullName: string;
  phone: string;
  role: string;
  department: string;
  status: EmployeeStatus;
  joiningDate: string; // YYYY-MM-DD
  /** Day of month (1-31) when this employee's monthly salary cycle begins/is due */
  salaryStartDay: number;
  monthlySalary: number;
  /** Optional profile photo (data URL in preview mode; file URL/path once backend is connected) */
  photoUrl?: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type EmployeeFormInput = Omit<
  Employee,
  'id' | 'employeeCode' | 'createdAt' | 'updatedAt'
>;

export type AttendanceStatus = 'present' | 'absent' | 'leave';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn?: string; // e.g., '09:00'
  checkOut?: string; // e.g., '17:00'
  note?: string;
  recordedAt: string;
}

export type SalaryCycleStatus = 'pending' | 'partially_paid' | 'paid';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'upi' | 'cheque';

export interface SalaryPayment {
  id: string;
  employeeId: string;
  /** Cycle month key, e.g., '2026-12' */
  cycleMonth: string;
  amount: number;
  /** Optional advance deduction applied during this payment */
  advanceDeduction: number;
  netPaid: number;
  paymentDate: string; // YYYY-MM-DD
  method: PaymentMethod;
  reference?: string;
  note?: string;
  createdAt: string;
}

export interface SalaryCycleSummary {
  employee: Employee;
  cycleMonth: string;
  dueDate: string; // YYYY-MM-DD (clamped to last valid day in shorter months)
  baseSalary: number;
  totalPaid: number;
  advanceDeducted: number;
  remaining: number;
  status: SalaryCycleStatus;
  payments: SalaryPayment[];
}

export type AdvanceTransactionType = 'advance' | 'repayment';

export interface AdvanceTransaction {
  id: string;
  employeeId: string;
  type: AdvanceTransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
  reason?: string;
  reference?: string;
  createdAt: string;
}

export type NotificationCategory =
  | 'salary'
  | 'attendance'
  | 'advance'
  | 'employee'
  | 'backup'
  | 'system';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  timestampLabel: string;
  unread: boolean;
  /** Optional route target for click-through navigation */
  targetPath?: string;
}

export interface WorkspaceSettings {
  appDisplayName: string;
  workspaceSubtitle: string;
  ownerDisplayName: string;
  ownerEmail: string;
  defaultCheckIn: string;
  defaultCheckOut: string;
  defaultSalaryStartDay: number;
  defaultPaymentMethod: PaymentMethod;
  shortMonthRule: 'last_valid_day';
  autoBackupReminderDays: number;
}

export interface AuthSession {
  authenticated: boolean;
  ownerName: string;
  ownerEmail: string;
  signedInAt?: string;
}

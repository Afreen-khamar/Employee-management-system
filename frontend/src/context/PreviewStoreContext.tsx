import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { appConfig } from '../config/appConfig';
import {
  DEFAULT_WORKSPACE_SETTINGS,
  PREVIEW_ADVANCES,
  PREVIEW_ASSIGNMENTS,
  PREVIEW_ATTENDANCE,
  PREVIEW_CLIENTS,
  PREVIEW_EMPLOYEES,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_PAYROLL,
} from '../data/previewData';
import type {
  AdvancePaymentStatus,
  AdvanceRecord,
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  Client,
  ClientFormInput,
  Employee,
  EmployeeFormInput,
  PaymentMethod,
  PayrollRecord,
  SalaryDeductions,
  StaffAssignment,
  WorkspaceSettings,
} from '../types';
import { formatCurrency } from '../utils/format';
import {
  generateLocalId,
  generateNextClientCode,
  generateNextEmployeeCode,
} from '../utils/idGenerator';
import {
  computeNetSalary,
  derivePayrollStatus,
} from '../utils/salaryCycle';

interface MarkAttendanceItem {
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
}

interface SaveAdvanceInput {
  employeeId: string;
  salaryMonth: string;
  defaultAmount: number;
  amount: number;
  paymentDate?: string;
  status: AdvancePaymentStatus;
  notes?: string;
}

interface SavePayrollInput {
  employeeId: string;
  salaryMonth: string;
  baseSalary: number;
  deductions: SalaryDeductions;
  deductedAdvanceIds: string[];
  advancePaymentDate?: string;
  amountPaid: number;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  reference?: string;
  note?: string;
}

interface PreviewStoreContextValue {
  isPreviewMode: boolean;
  referenceDate: string;
  session: AuthSession;
  signInPreview: (email: string) => void;
  signOut: () => void;

  // Employees
  employees: Employee[];
  nextEmployeeCode: string;
  addEmployee: (input: EmployeeFormInput) => Employee;
  updateEmployee: (id: string, input: EmployeeFormInput) => void;
  deleteEmployee: (id: string) => void;
  getEmployeeById: (id: string) => Employee | undefined;

  // Clients & append-only staff assignments
  clients: Client[];
  nextClientCode: string;
  addClient: (input: ClientFormInput) => Client;
  updateClient: (id: string, input: ClientFormInput) => void;
  completeClient: (id: string, completionDate: string) => void;
  getClientById: (id: string) => Client | undefined;

  assignments: StaffAssignment[];
  assignEmployeesToClient: (
    clientId: string,
    employeeIds: string[],
    startDate: string,
    roleNote?: string,
  ) => void;
  replaceStaffAssignment: (
    assignmentId: string,
    replacementEmployeeId: string,
    replacedDate: string,
    reason?: string,
  ) => void;
  removeStaffAssignment: (assignmentId: string, endDate: string, reason?: string) => void;

  // Attendance
  attendance: AttendanceRecord[];
  saveAttendanceBatch: (items: MarkAttendanceItem[]) => void;

  // Advances (no repayment, no balance)
  advances: AdvanceRecord[];
  addAdvance: (input: SaveAdvanceInput) => AdvanceRecord;
  updateAdvance: (id: string, input: Partial<SaveAdvanceInput>) => void;
  deleteAdvance: (id: string) => void;

  // Payroll & Payslips
  payrollRecords: PayrollRecord[];
  savePayrollRecord: (input: SavePayrollInput) => PayrollRecord;

  // Notifications
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings & backup
  settings: WorkspaceSettings;
  updateSettings: (partial: Partial<WorkspaceSettings>) => void;
  exportBackupSnapshot: () => string;

  // Toast
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
}

const PreviewStoreContext = createContext<PreviewStoreContextValue | null>(null);

const DEFAULT_REFERENCE_DATE = '2026-12-29';

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession>({
    authenticated: false,
    ownerName: appConfig.ownerDisplayName,
    ownerEmail: appConfig.ownerEmailPlaceholder,
  });
  const [employees, setEmployees] = useState<Employee[]>(PREVIEW_EMPLOYEES);
  const [clients, setClients] = useState<Client[]>(PREVIEW_CLIENTS);
  const [assignments, setAssignments] = useState<StaffAssignment[]>(PREVIEW_ASSIGNMENTS);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(PREVIEW_ATTENDANCE);
  const [advances, setAdvances] = useState<AdvanceRecord[]>(PREVIEW_ADVANCES);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>(PREVIEW_PAYROLL);
  const [notifications, setNotifications] = useState<AppNotification[]>(PREVIEW_NOTIFICATIONS);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_WORKSPACE_SETTINGS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    document.title = settings.appDisplayName || appConfig.appName;
  }, [settings.appDisplayName]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const signInPreview = useCallback(
    (email: string) => {
      setSession({
        authenticated: true,
        ownerName: settings.ownerDisplayName || appConfig.ownerDisplayName,
        ownerEmail:
          email.trim() || settings.ownerEmail || appConfig.ownerEmailPlaceholder,
        signedInAt: new Date().toISOString(),
      });
    },
    [settings.ownerDisplayName, settings.ownerEmail],
  );

  const signOut = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      authenticated: false,
      signedInAt: undefined,
    }));
  }, []);

  const nextEmployeeCode = useMemo(
    () =>
      generateNextEmployeeCode(
        employees,
        settings.employeeIdPrefix,
        settings.employeeIdPadding,
      ),
    [employees, settings.employeeIdPadding, settings.employeeIdPrefix],
  );

  const nextClientCode = useMemo(
    () =>
      generateNextClientCode(
        clients,
        settings.clientIdPrefix,
        settings.clientIdPadding,
      ),
    [clients, settings.clientIdPadding, settings.clientIdPrefix],
  );

  const pushNotification = useCallback(
    (item: Omit<AppNotification, 'id' | 'timestampLabel' | 'unread'>) => {
      const next: AppNotification = {
        ...item,
        id: generateLocalId('not'),
        timestampLabel: 'Just now (preview)',
        unread: true,
      };
      setNotifications((prev) => [next, ...prev]);
    },
    [],
  );

  // ---------------- Employees ----------------
  const addEmployee = useCallback(
    (input: EmployeeFormInput): Employee => {
      const now = new Date().toISOString();
      const created: Employee = {
        ...input,
        id: generateLocalId('emp'),
        employeeCode: generateNextEmployeeCode(
          employees,
          settings.employeeIdPrefix,
          settings.employeeIdPadding,
        ),
        createdAt: now,
        updatedAt: now,
      };
      setEmployees((prev) => [created, ...prev]);
      pushNotification({
        category: 'employee',
        title: 'Employee added',
        description: `${created.fullName} (${created.employeeCode})`,
        targetPath: `/employees/${created.id}`,
      });
      showToast(`Employee ${created.employeeCode} added (preview session)`);
      return created;
    },
    [
      employees,
      pushNotification,
      settings.employeeIdPadding,
      settings.employeeIdPrefix,
      showToast,
    ],
  );

  const updateEmployee = useCallback(
    (id: string, input: EmployeeFormInput) => {
      const now = new Date().toISOString();
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === id ? { ...emp, ...input, updatedAt: now } : emp,
        ),
      );
      showToast('Employee record updated (preview session)');
    },
    [showToast],
  );

  const deleteEmployee = useCallback(
    (id: string) => {
      const target = employees.find((e) => e.id === id);
      setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      setAttendance((prev) => prev.filter((a) => a.employeeId !== id));
      showToast(
        target
          ? `Employee ${target.employeeCode} removed (preview session)`
          : 'Employee removed (preview session)',
      );
    },
    [employees, showToast],
  );

  const getEmployeeById = useCallback(
    (id: string) => employees.find((e) => e.id === id),
    [employees],
  );

  // ---------------- Clients & Assignments ----------------
  const addClient = useCallback(
    (input: ClientFormInput): Client => {
      const now = new Date().toISOString();
      const created: Client = {
        ...input,
        id: generateLocalId('clt'),
        clientCode: generateNextClientCode(
          clients,
          settings.clientIdPrefix,
          settings.clientIdPadding,
        ),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      setClients((prev) => [created, ...prev]);
      pushNotification({
        category: 'client',
        title: 'Client added',
        description: `${created.fullName} (${created.clientCode})`,
        targetPath: `/clients/${created.id}`,
      });
      showToast(`Client ${created.clientCode} added (preview session)`);
      return created;
    },
    [
      clients,
      pushNotification,
      settings.clientIdPadding,
      settings.clientIdPrefix,
      showToast,
    ],
  );

  const updateClient = useCallback(
    (id: string, input: ClientFormInput) => {
      const now = new Date().toISOString();
      setClients((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...input, updatedAt: now } : c,
        ),
      );
      showToast('Client details updated (preview session)');
    },
    [showToast],
  );

  const completeClient = useCallback(
    (id: string, completionDate: string) => {
      const now = new Date().toISOString();
      const target = clients.find((c) => c.id === id);
      setClients((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, status: 'completed', completionDate, updatedAt: now }
            : c,
        ),
      );
      // Mark active assignments as completed while preserving all history
      setAssignments((prev) =>
        prev.map((asg) =>
          asg.clientId === id && asg.status === 'active'
            ? { ...asg, status: 'completed', endDate: completionDate }
            : asg,
        ),
      );
      if (target) {
        pushNotification({
          category: 'client',
          title: 'Client service completed',
          description: `${target.fullName} (${target.clientCode})`,
          targetPath: `/clients/${id}`,
        });
      }
      showToast('Client marked as completed. History preserved.');
    },
    [clients, pushNotification, showToast],
  );

  const getClientById = useCallback(
    (id: string) => clients.find((c) => c.id === id),
    [clients],
  );

  const assignEmployeesToClient = useCallback(
    (
      clientId: string,
      employeeIds: string[],
      startDate: string,
      roleNote?: string,
    ) => {
      const now = new Date().toISOString();
      const newRecords: StaffAssignment[] = employeeIds.map((empId) => ({
        id: generateLocalId('asg'),
        clientId,
        employeeId: empId,
        roleNote: roleNote?.trim() || undefined,
        startDate,
        status: 'active',
        createdAt: now,
      }));
      setAssignments((prev) => [...newRecords, ...prev]);

      const client = clients.find((c) => c.id === clientId);
      pushNotification({
        category: 'assignment',
        title: `${newRecords.length} staff assigned`,
        description: `${client?.fullName ?? 'Client'} (${client?.clientCode ?? ''})`,
        targetPath: `/clients/${clientId}`,
      });
      showToast(
        `${newRecords.length} ${newRecords.length === 1 ? 'employee' : 'employees'} assigned`,
      );
    },
    [clients, pushNotification, showToast],
  );

  const replaceStaffAssignment = useCallback(
    (
      assignmentId: string,
      replacementEmployeeId: string,
      replacedDate: string,
      reason?: string,
    ) => {
      const existing = assignments.find((a) => a.id === assignmentId);
      if (!existing) return;
      const now = new Date().toISOString();

      // NEVER overwrite or delete the old record: mark it 'replaced' and append a new active record
      const newAssignment: StaffAssignment = {
        id: generateLocalId('asg'),
        clientId: existing.clientId,
        employeeId: replacementEmployeeId,
        roleNote: existing.roleNote,
        startDate: replacedDate,
        status: 'active',
        createdAt: now,
      };

      setAssignments((prev) => [
        newAssignment,
        ...prev.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                status: 'replaced' as const,
                endDate: replacedDate,
                replacedByEmployeeId: replacementEmployeeId,
                replacedDate,
                replacementReason: reason?.trim() || undefined,
              }
            : a,
        ),
      ]);

      const client = clients.find((c) => c.id === existing.clientId);
      const oldEmp = employees.find((e) => e.id === existing.employeeId);
      const newEmp = employees.find((e) => e.id === replacementEmployeeId);
      pushNotification({
        category: 'assignment',
        title: 'Staff replacement recorded',
        description: `${client?.fullName ?? 'Client'} · ${newEmp?.fullName ?? 'New staff'} replaced ${oldEmp?.fullName ?? 'staff'}`,
        targetPath: `/clients/${existing.clientId}`,
      });
      showToast('Staff replaced. Previous assignment preserved in history.');
    },
    [assignments, clients, employees, pushNotification, showToast],
  );

  const removeStaffAssignment = useCallback(
    (assignmentId: string, endDate: string, reason?: string) => {
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                status: 'removed' as const,
                endDate,
                replacementReason: reason?.trim() || undefined,
              }
            : a,
        ),
      );
      showToast('Staff removed from active duty. Record kept in history.');
    },
    [showToast],
  );

  // ---------------- Attendance ----------------
  const saveAttendanceBatch = useCallback(
    (items: MarkAttendanceItem[]) => {
      const now = new Date().toISOString();
      setAttendance((prev) => {
        const next = [...prev];
        for (const item of items) {
          const idx = next.findIndex(
            (r) => r.employeeId === item.employeeId && r.date === item.date,
          );
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              status: item.status,
              checkIn:
                item.status === 'present' || item.status === 'half_day'
                  ? item.checkIn
                  : undefined,
              checkOut:
                item.status === 'present' || item.status === 'half_day'
                  ? item.checkOut
                  : undefined,
              note: item.note,
              recordedAt: now,
            };
          } else {
            next.push({
              id: generateLocalId('att'),
              employeeId: item.employeeId,
              date: item.date,
              status: item.status,
              checkIn:
                item.status === 'present' || item.status === 'half_day'
                  ? item.checkIn
                  : undefined,
              checkOut:
                item.status === 'present' || item.status === 'half_day'
                  ? item.checkOut
                  : undefined,
              note: item.note,
              recordedAt: now,
            });
          }
        }
        return next;
      });
      showToast(
        `${items.length} attendance ${items.length === 1 ? 'record' : 'records'} saved (preview)`,
      );
    },
    [showToast],
  );

  // ---------------- Advances (no repayment, no balance) ----------------
  const addAdvance = useCallback(
    (input: SaveAdvanceInput): AdvanceRecord => {
      const now = new Date().toISOString();
      const created: AdvanceRecord = {
        ...input,
        id: generateLocalId('adv'),
        paymentDate: input.status === 'paid' ? input.paymentDate : undefined,
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      setAdvances((prev) => [created, ...prev]);

      const emp = employees.find((e) => e.id === input.employeeId);
      pushNotification({
        category: 'advance',
        title:
          created.status === 'paid'
            ? 'Advance paid'
            : 'Advance recorded (Not Paid)',
        description: `${emp?.fullName ?? 'Employee'} · ${formatCurrency(created.amount)} (${created.salaryMonth})`,
        targetPath: '/advances',
      });
      showToast('Advance record added (preview session)');
      return created;
    },
    [employees, pushNotification, showToast],
  );

  const updateAdvance = useCallback(
    (id: string, input: Partial<SaveAdvanceInput>) => {
      const now = new Date().toISOString();
      setAdvances((prev) =>
        prev.map((adv) => {
          if (adv.id !== id) return adv;
          const nextStatus = input.status ?? adv.status;
          return {
            ...adv,
            ...input,
            status: nextStatus,
            paymentDate:
              nextStatus === 'paid'
                ? input.paymentDate ?? adv.paymentDate
                : undefined,
            updatedAt: now,
          };
        }),
      );
      showToast('Advance record updated (preview session)');
    },
    [showToast],
  );

  const deleteAdvance = useCallback(
    (id: string) => {
      setAdvances((prev) => prev.filter((a) => a.id !== id));
      showToast('Advance record removed (preview session)');
    },
    [showToast],
  );

  // ---------------- Payroll & Payslips ----------------
  const savePayrollRecord = useCallback(
    (input: SavePayrollInput): PayrollRecord => {
      const now = new Date().toISOString();
      const { totalDeductions, netPayable } = computeNetSalary(
        input.baseSalary,
        input.deductions,
      );
      const safePaid = Math.max(0, Math.round(input.amountPaid));
      const remainingBalance = Math.max(0, netPayable - safePaid);
      const status = derivePayrollStatus(netPayable, safePaid);

      const existingIdx = payrollRecords.findIndex(
        (r) =>
          r.employeeId === input.employeeId &&
          r.salaryMonth === input.salaryMonth,
      );

      const record: PayrollRecord = {
        id:
          existingIdx >= 0
            ? payrollRecords[existingIdx].id
            : generateLocalId('pay'),
        employeeId: input.employeeId,
        salaryMonth: input.salaryMonth,
        baseSalary: Math.round(input.baseSalary),
        deductions: {
          advance: input.deductions.advance,
          food: input.deductions.food,
          accommodation: input.deductions.accommodation,
          transport: input.deductions.transport,
          penalty: input.deductions.penalty,
          leave: input.deductions.leave,
        },
        deductedAdvanceIds: input.deductedAdvanceIds,
        advancePaymentDate: input.advancePaymentDate,
        totalDeductions,
        netPayable,
        amountPaid: safePaid,
        remainingBalance,
        paymentDate: safePaid > 0 ? input.paymentDate : undefined,
        paymentMethod: safePaid > 0 ? input.paymentMethod : undefined,
        reference: input.reference?.trim() || undefined,
        note: input.note?.trim() || undefined,
        status,
        updatedAt: now,
      };

      setPayrollRecords((prev) => {
        const idx = prev.findIndex((r) => r.id === record.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy;
        }
        return [record, ...prev];
      });

      const emp = employees.find((e) => e.id === input.employeeId);
      pushNotification({
        category: 'salary',
        title: `Payroll saved (${status.replace('_', ' ')})`,
        description: `${emp?.fullName ?? 'Employee'} · ${input.salaryMonth} · Net ${formatCurrency(record.netPayable)}`,
        targetPath: '/payroll',
      });
      showToast('Payroll record saved (preview session)');
      return record;
    },
    [employees, payrollRecords, pushNotification, showToast],
  );

  // ---------------- Notifications ----------------
  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast('All notifications marked as read');
  }, [showToast]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  // ---------------- Settings & Backup ----------------
  const updateSettings = useCallback(
    (partial: Partial<WorkspaceSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      showToast('Company & admin settings updated (preview session)');
    },
    [showToast],
  );

  const exportBackupSnapshot = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        mode: 'UI_PREVIEW_SNAPSHOT',
        company: settings.appDisplayName,
        settings,
        employees,
        clients,
        assignments,
        attendance,
        advances,
        payrollRecords,
      },
      null,
      2,
    );
  }, [
    advances,
    assignments,
    attendance,
    clients,
    employees,
    payrollRecords,
    settings,
  ]);

  const value = useMemo<PreviewStoreContextValue>(
    () => ({
      isPreviewMode: appConfig.dataMode === 'preview',
      referenceDate: DEFAULT_REFERENCE_DATE,
      session,
      signInPreview,
      signOut,
      employees,
      nextEmployeeCode,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      getEmployeeById,
      clients,
      nextClientCode,
      addClient,
      updateClient,
      completeClient,
      getClientById,
      assignments,
      assignEmployeesToClient,
      replaceStaffAssignment,
      removeStaffAssignment,
      attendance,
      saveAttendanceBatch,
      advances,
      addAdvance,
      updateAdvance,
      deleteAdvance,
      payrollRecords,
      savePayrollRecord,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      exportBackupSnapshot,
      toastMessage,
      showToast,
      dismissToast,
    }),
    [
      session,
      signInPreview,
      signOut,
      employees,
      nextEmployeeCode,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      getEmployeeById,
      clients,
      nextClientCode,
      addClient,
      updateClient,
      completeClient,
      getClientById,
      assignments,
      assignEmployeesToClient,
      replaceStaffAssignment,
      removeStaffAssignment,
      attendance,
      saveAttendanceBatch,
      advances,
      addAdvance,
      updateAdvance,
      deleteAdvance,
      payrollRecords,
      savePayrollRecord,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      exportBackupSnapshot,
      toastMessage,
      showToast,
      dismissToast,
    ],
  );

  return (
    <PreviewStoreContext.Provider value={value}>
      {children}
    </PreviewStoreContext.Provider>
  );
}

export function usePreviewStore() {
  const ctx = useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error('usePreviewStore must be used inside PreviewStoreProvider');
  }
  return ctx;
}

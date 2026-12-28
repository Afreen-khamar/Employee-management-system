import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { appConfig } from '../config/appConfig';
import {
  DEFAULT_WORKSPACE_SETTINGS,
  PREVIEW_ADVANCES,
  PREVIEW_ATTENDANCE,
  PREVIEW_EMPLOYEES,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_PAYMENTS,
} from '../data/previewData';
import type {
  AdvanceTransaction,
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  Employee,
  EmployeeFormInput,
  PaymentMethod,
  SalaryPayment,
  WorkspaceSettings,
} from '../types';
import { formatCurrency } from '../utils/format';
import { generateLocalId, generateNextEmployeeCode } from '../utils/idGenerator';

interface RecordPaymentInput {
  employeeId: string;
  cycleMonth: string;
  amount: number;
  advanceDeduction: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  note?: string;
}

interface RecordAdvanceInput {
  employeeId: string;
  type: 'advance' | 'repayment';
  amount: number;
  date: string;
  method: PaymentMethod;
  reason?: string;
  reference?: string;
}

interface MarkAttendanceItem {
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
}

interface PreviewStoreContextValue {
  /** Always true while running without Node.js + Express + SQLite backend */
  isPreviewMode: boolean;
  /** Fixed reference date aligned with workspace sample data */
  referenceDate: string;
  session: AuthSession;
  signInPreview: (email: string) => void;
  signOut: () => void;

  employees: Employee[];
  nextEmployeeCode: string;
  addEmployee: (input: EmployeeFormInput) => Employee;
  updateEmployee: (id: string, input: EmployeeFormInput) => void;
  deleteEmployee: (id: string) => void;
  getEmployeeById: (id: string) => Employee | undefined;

  attendance: AttendanceRecord[];
  saveAttendanceBatch: (items: MarkAttendanceItem[]) => void;

  payments: SalaryPayment[];
  recordSalaryPayment: (input: RecordPaymentInput) => SalaryPayment;

  advances: AdvanceTransaction[];
  recordAdvanceTransaction: (input: RecordAdvanceInput) => AdvanceTransaction;

  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  settings: WorkspaceSettings;
  updateSettings: (partial: Partial<WorkspaceSettings>) => void;

  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;

  exportBackupSnapshot: () => string;
}

const PreviewStoreContext = createContext<PreviewStoreContextValue | null>(null);

const DEFAULT_REFERENCE_DATE = '2026-12-28';

/**
 * In-memory preview store.
 * Keeps forms, CRUD flows, filters, and reports interactive during frontend testing
 * without writing misleading data to localStorage or pretending to save to SQLite.
 */
export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession>({
    authenticated: false,
    ownerName: appConfig.ownerDisplayName,
    ownerEmail: appConfig.ownerEmailPlaceholder,
  });
  const [employees, setEmployees] = useState<Employee[]>(PREVIEW_EMPLOYEES);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(PREVIEW_ATTENDANCE);
  const [payments, setPayments] = useState<SalaryPayment[]>(PREVIEW_PAYMENTS);
  const [advances, setAdvances] = useState<AdvanceTransaction[]>(PREVIEW_ADVANCES);
  const [notifications, setNotifications] = useState<AppNotification[]>(PREVIEW_NOTIFICATIONS);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_WORKSPACE_SETTINGS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const signInPreview = useCallback((email: string) => {
    setSession({
      authenticated: true,
      ownerName: settings.ownerDisplayName || appConfig.ownerDisplayName,
      ownerEmail: email.trim() || settings.ownerEmail || appConfig.ownerEmailPlaceholder,
      signedInAt: new Date().toISOString(),
    });
  }, [settings.ownerDisplayName, settings.ownerEmail]);

  const signOut = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      authenticated: false,
      signedInAt: undefined,
    }));
  }, []);

  const nextEmployeeCode = useMemo(
    () => generateNextEmployeeCode(employees),
    [employees],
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

  const addEmployee = useCallback(
    (input: EmployeeFormInput): Employee => {
      const now = new Date().toISOString();
      const created: Employee = {
        ...input,
        id: generateLocalId('emp'),
        employeeCode: generateNextEmployeeCode(employees),
        createdAt: now,
        updatedAt: now,
      };
      setEmployees((prev) => [created, ...prev]);
      pushNotification({
        category: 'employee',
        title: 'Employee added (preview)',
        description: `${created.fullName} (${created.employeeCode})`,
        targetPath: `/employees/${created.id}`,
      });
      showToast(`Preview updated: ${created.employeeCode} added (not saved to database)`);
      return created;
    },
    [employees, pushNotification, showToast],
  );

  const updateEmployee = useCallback(
    (id: string, input: EmployeeFormInput) => {
      const now = new Date().toISOString();
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === id ? { ...emp, ...input, updatedAt: now } : emp,
        ),
      );
      showToast('Preview updated: employee details modified (not saved to database)');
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
          ? `Preview updated: ${target.employeeCode} removed (not saved to database)`
          : 'Preview updated: employee removed',
      );
    },
    [employees, showToast],
  );

  const getEmployeeById = useCallback(
    (id: string) => employees.find((e) => e.id === id),
    [employees],
  );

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
              checkIn: item.status === 'present' ? item.checkIn : undefined,
              checkOut: item.status === 'present' ? item.checkOut : undefined,
              note: item.note,
              recordedAt: now,
            };
          } else {
            next.push({
              id: generateLocalId('att'),
              employeeId: item.employeeId,
              date: item.date,
              status: item.status,
              checkIn: item.status === 'present' ? item.checkIn : undefined,
              checkOut: item.status === 'present' ? item.checkOut : undefined,
              note: item.note,
              recordedAt: now,
            });
          }
        }
        return next;
      });
      showToast(
        `Preview updated: ${items.length} attendance ${items.length === 1 ? 'record' : 'records'} updated (not saved to database)`,
      );
    },
    [showToast],
  );

  const recordSalaryPayment = useCallback(
    (input: RecordPaymentInput): SalaryPayment => {
      const now = new Date().toISOString();
      const netPaid = Math.max(0, input.amount - input.advanceDeduction);
      const created: SalaryPayment = {
        id: generateLocalId('pay'),
        employeeId: input.employeeId,
        cycleMonth: input.cycleMonth,
        amount: input.amount,
        advanceDeduction: input.advanceDeduction,
        netPaid,
        paymentDate: input.paymentDate,
        method: input.method,
        reference: input.reference?.trim() || `PAY-${Date.now().toString().slice(-6)}`,
        note: input.note?.trim(),
        createdAt: now,
      };
      setPayments((prev) => [created, ...prev]);

      if (input.advanceDeduction > 0) {
        const repayment: AdvanceTransaction = {
          id: generateLocalId('adv'),
          employeeId: input.employeeId,
          type: 'repayment',
          amount: input.advanceDeduction,
          date: input.paymentDate,
          method: input.method,
          reason: `Deducted from ${input.cycleMonth} salary`,
          reference: created.reference,
          createdAt: now,
        };
        setAdvances((prev) => [repayment, ...prev]);
      }

      const emp = employees.find((e) => e.id === input.employeeId);
      pushNotification({
        category: 'salary',
        title: 'Salary payment recorded (preview)',
        description: `${emp?.fullName ?? 'Employee'} · ${formatCurrency(created.amount)}`,
        targetPath: '/payroll',
      });
      showToast('Preview updated: salary payment recorded (not saved to database)');
      return created;
    },
    [employees, pushNotification, showToast],
  );

  const recordAdvanceTransaction = useCallback(
    (input: RecordAdvanceInput): AdvanceTransaction => {
      const now = new Date().toISOString();
      const created: AdvanceTransaction = {
        id: generateLocalId('adv'),
        employeeId: input.employeeId,
        type: input.type,
        amount: input.amount,
        date: input.date,
        method: input.method,
        reason: input.reason?.trim(),
        reference:
          input.reference?.trim() ||
          `${input.type === 'advance' ? 'ADV' : 'REP'}-${Date.now().toString().slice(-6)}`,
        createdAt: now,
      };
      setAdvances((prev) => [created, ...prev]);
      const emp = employees.find((e) => e.id === input.employeeId);
      pushNotification({
        category: 'advance',
        title:
          input.type === 'advance'
            ? 'Salary advance recorded (preview)'
            : 'Advance repayment recorded (preview)',
        description: `${emp?.fullName ?? 'Employee'} · ${formatCurrency(created.amount)}`,
        targetPath: '/advances',
      });
      showToast(
        `Preview updated: ${input.type} recorded (not saved to database)`,
      );
      return created;
    },
    [employees, pushNotification, showToast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast('All preview notifications marked as read');
  }, [showToast]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  const updateSettings = useCallback(
    (partial: Partial<WorkspaceSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      showToast('Preview updated: settings applied for this session only');
    },
    [showToast],
  );

  const exportBackupSnapshot = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: 'UI_PREVIEW_SNAPSHOT',
      note: 'This JSON export contains in-memory preview data only. Real SQLite backup will be powered by the Node.js + Express backend.',
      appConfig: {
        appName: appConfig.appName,
        version: appConfig.version,
        employeeIdPrefix: appConfig.employeeIdPrefix,
      },
      settings,
      employees,
      attendance,
      payments,
      advances,
    };
    return JSON.stringify(payload, null, 2);
  }, [advances, attendance, employees, payments, settings]);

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
      attendance,
      saveAttendanceBatch,
      payments,
      recordSalaryPayment,
      advances,
      recordAdvanceTransaction,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      toastMessage,
      showToast,
      dismissToast,
      exportBackupSnapshot,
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
      attendance,
      saveAttendanceBatch,
      payments,
      recordSalaryPayment,
      advances,
      recordAdvanceTransaction,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      toastMessage,
      showToast,
      dismissToast,
      exportBackupSnapshot,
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

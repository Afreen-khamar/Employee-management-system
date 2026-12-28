import { appConfig } from '../config/appConfig';
import { apiRequest } from './apiClient';
import type {
  AdvanceTransaction,
  AttendanceRecord,
  Employee,
  EmployeeFormInput,
  SalaryPayment,
  WorkspaceSettings,
} from '../types';

/**
 * Service contract prepared for the Node.js + Express + SQLite backend.
 * When `appConfig.dataMode` switches to `'api'`, UI components can call these
 * methods without changing presentation logic.
 */
export const backendService = {
  isApiConnected: () => appConfig.dataMode === 'api',

  employees: {
    list: () => apiRequest<Employee[]>('/employees'),
    create: (payload: EmployeeFormInput) =>
      apiRequest<Employee>('/employees', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: Partial<EmployeeFormInput>) =>
      apiRequest<Employee>(`/employees/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/employees/${id}`, {
        method: 'DELETE',
      }),
  },

  attendance: {
    listByDate: (date: string) =>
      apiRequest<AttendanceRecord[]>(`/attendance?date=${encodeURIComponent(date)}`),
    upsertBatch: (records: Omit<AttendanceRecord, 'id' | 'recordedAt'>[]) =>
      apiRequest<AttendanceRecord[]>('/attendance/batch', {
        method: 'POST',
        body: JSON.stringify({ records }),
      }),
  },

  payroll: {
    listPayments: (month?: string) =>
      apiRequest<SalaryPayment[]>(
        month ? `/payments?month=${encodeURIComponent(month)}` : '/payments',
      ),
    recordPayment: (payload: Omit<SalaryPayment, 'id' | 'createdAt'>) =>
      apiRequest<SalaryPayment>('/payments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  advances: {
    list: () => apiRequest<AdvanceTransaction[]>('/advances'),
    record: (payload: Omit<AdvanceTransaction, 'id' | 'createdAt'>) =>
      apiRequest<AdvanceTransaction>('/advances', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  settings: {
    get: () => apiRequest<WorkspaceSettings>('/settings'),
    update: (payload: Partial<WorkspaceSettings>) =>
      apiRequest<WorkspaceSettings>('/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },

  backup: {
    exportSnapshotUrl: () => `${appConfig.apiBaseUrl}/backup/export`,
  },
};

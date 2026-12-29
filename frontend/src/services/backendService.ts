import { appConfig } from '../config/appConfig';
import { apiRequest } from './apiClient';
import type {
  AdvanceRecord,
  AttendanceRecord,
  Client,
  ClientFormInput,
  Employee,
  EmployeeFormInput,
  PayrollRecord,
  StaffAssignment,
  WorkspaceSettings,
} from '../types';

/**
 * Service contract prepared for the future Node.js + Express + SQLite backend.
 * Currently unused while `appConfig.dataMode === 'preview'`.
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

  clients: {
    list: () => apiRequest<Client[]>('/clients'),
    create: (payload: ClientFormInput) =>
      apiRequest<Client>('/clients', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: Partial<ClientFormInput>) =>
      apiRequest<Client>(`/clients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    complete: (id: string, completionDate: string) =>
      apiRequest<Client>(`/clients/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ completionDate }),
      }),
  },

  assignments: {
    listByClient: (clientId: string) =>
      apiRequest<StaffAssignment[]>(`/clients/${clientId}/assignments`),
    assign: (clientId: string, payload: { employeeIds: string[]; startDate: string; roleNote?: string }) =>
      apiRequest<StaffAssignment[]>(`/clients/${clientId}/assignments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    replace: (assignmentId: string, payload: { replacementEmployeeId: string; replacedDate: string; reason?: string }) =>
      apiRequest<StaffAssignment>(`/assignments/${assignmentId}/replace`, {
        method: 'POST',
        body: JSON.stringify(payload),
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

  advances: {
    list: () => apiRequest<AdvanceRecord[]>('/advances'),
    create: (payload: Omit<AdvanceRecord, 'id' | 'createdAt' | 'updatedAt'>) =>
      apiRequest<AdvanceRecord>('/advances', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  payroll: {
    list: (month?: string) =>
      apiRequest<PayrollRecord[]>(
        month ? `/payroll?month=${encodeURIComponent(month)}` : '/payroll',
      ),
    save: (payload: Omit<PayrollRecord, 'id' | 'updatedAt'>) =>
      apiRequest<PayrollRecord>('/payroll', {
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
};

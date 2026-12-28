import { appConfig } from '../config/appConfig';
import type { Employee } from '../types';

/**
 * Generates the next automatic employee code in `EMP-0001` format.
 * Scans existing employee codes and increments the highest numeric suffix.
 */
export function generateNextEmployeeCode(
  employees: Pick<Employee, 'employeeCode'>[],
  prefix = appConfig.employeeIdPrefix,
  padding = appConfig.employeeIdPadding,
): string {
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escapedPrefix}-(\\d+)$`, 'i');

  let maxNumber = 0;
  for (const emp of employees) {
    const match = emp.employeeCode.trim().match(pattern);
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value) && value > maxNumber) {
        maxNumber = value;
      }
    }
  }

  const nextNumber = maxNumber + 1;
  return `${prefix.toUpperCase()}-${String(nextNumber).padStart(padding, '0')}`;
}

/**
 * Generates a unique in-memory ID for preview records.
 * The backend SQLite database will assign authoritative IDs once connected.
 */
export function generateLocalId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${stamp}_${rand}`;
}

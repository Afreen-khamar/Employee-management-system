import type {
  AdvanceTransaction,
  Employee,
  SalaryCycleStatus,
  SalaryCycleSummary,
  SalaryPayment,
} from '../types';

/**
 * Returns the last valid calendar day of a given month (1-indexed month).
 */
export function getLastDayOfMonth(year: number, month1Indexed: number): number {
  return new Date(year, month1Indexed, 0).getDate();
}

/**
 * Calculates a salary cycle due date (YYYY-MM-DD) for a given month key (`YYYY-MM`).
 * Follows the employee's salary start day; shorter months clamp to their last valid day.
 */
export function getCycleDueDate(monthKey: string, salaryStartDay: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = getLastDayOfMonth(year, month);
  const clampedDay = Math.min(Math.max(1, Math.round(salaryStartDay)), lastDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

/**
 * Builds monthly salary cycle summaries for all employees in a given month.
 */
export function computeSalaryCycles(
  employees: Employee[],
  payments: SalaryPayment[],
  cycleMonth: string,
): SalaryCycleSummary[] {
  return employees
    .filter((emp) => emp.status !== 'left' || payments.some((p) => p.employeeId === emp.id && p.cycleMonth === cycleMonth))
    .map((employee) => {
      const empPayments = payments.filter(
        (p) => p.employeeId === employee.id && p.cycleMonth === cycleMonth,
      );
      const totalPaid = empPayments.reduce((sum, p) => sum + p.amount, 0);
      const advanceDeducted = empPayments.reduce(
        (sum, p) => sum + p.advanceDeduction,
        0,
      );
      const remaining = Math.max(0, employee.monthlySalary - totalPaid);

      let status: SalaryCycleStatus = 'pending';
      if (remaining === 0 && employee.monthlySalary > 0) {
        status = 'paid';
      } else if (totalPaid > 0) {
        status = 'partially_paid';
      }

      return {
        employee,
        cycleMonth,
        dueDate: getCycleDueDate(cycleMonth, employee.salaryStartDay),
        baseSalary: employee.monthlySalary,
        totalPaid,
        advanceDeducted,
        remaining,
        status,
        payments: empPayments,
      };
    });
}

/**
 * Calculates total outstanding salary advance balance for an employee.
 */
export function computeEmployeeAdvanceBalance(
  employeeId: string,
  transactions: AdvanceTransaction[],
): number {
  return transactions
    .filter((tx) => tx.employeeId === employeeId)
    .reduce((balance, tx) => {
      return tx.type === 'advance' ? balance + tx.amount : balance - tx.amount;
    }, 0);
}

/**
 * Builds a CSV string safely escaped for download previews.
 */
export function buildCsv(headers: string[], rows: (string | number)[][]): string {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

import { useMemo, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { usePreviewStore } from '../context/PreviewStoreContext';
import {
  buildCsv,
  computeEmployeeAdvanceBalance,
  computeSalaryCycles,
  triggerTextDownload,
} from '../utils/salaryCycle';
import { formatCurrency, formatMonthLabel } from '../utils/format';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { StatCard } from '../components/ui/StatCard';

export function ReportsPage() {
  const { employees, attendance, payments, advances, referenceDate, showToast } =
    usePreviewStore();
  const [month, setMonth] = useState(referenceDate.slice(0, 7));

  const report = useMemo(() => {
    const activeCount = employees.filter((e) => e.status === 'active').length;
    const inactiveCount = employees.filter((e) => e.status === 'inactive').length;
    const leftCount = employees.filter((e) => e.status === 'left').length;

    const monthAttendance = attendance.filter((a) => a.date.startsWith(month));
    const present = monthAttendance.filter((a) => a.status === 'present').length;
    const absent = monthAttendance.filter((a) => a.status === 'absent').length;
    const leave = monthAttendance.filter((a) => a.status === 'leave').length;
    const totalAtt = present + absent + leave;

    const cycles = computeSalaryCycles(employees, payments, month);
    const totalPayrollDue = cycles.reduce((s, c) => s + c.baseSalary, 0);
    const totalPayrollPaid = cycles.reduce((s, c) => s + c.totalPaid, 0);
    const totalPayrollPending = cycles.reduce((s, c) => s + c.remaining, 0);
    const payrollPct =
      totalPayrollDue > 0
        ? Math.min(100, Math.round((totalPayrollPaid / totalPayrollDue) * 100))
        : 0;

    const advanceOutstanding = employees.reduce(
      (s, emp) => s + Math.max(0, computeEmployeeAdvanceBalance(emp.id, advances)),
      0,
    );

    const departments = Array.from(
      employees.reduce((map, emp) => {
        map.set(emp.department, (map.get(emp.department) ?? 0) + 1);
        return map;
      }, new Map<string, number>()),
    );

    return {
      activeCount,
      inactiveCount,
      leftCount,
      present,
      absent,
      leave,
      totalAtt,
      cycles,
      totalPayrollDue,
      totalPayrollPaid,
      totalPayrollPending,
      payrollPct,
      advanceOutstanding,
      departments,
    };
  }, [advances, attendance, employees, month, payments]);

  const handleExportReport = () => {
    const csv = buildCsv(
      [
        'Employee Code',
        'Employee Name',
        'Department',
        'Status',
        'Monthly Salary',
        'Paid This Month',
        'Pending This Month',
        'Advance Balance',
      ],
      report.cycles.map((c) => [
        c.employee.employeeCode,
        c.employee.fullName,
        c.employee.department,
        c.employee.status,
        c.baseSalary,
        c.totalPaid,
        c.remaining,
        Math.max(0, computeEmployeeAdvanceBalance(c.employee.id, advances)),
      ]),
    );
    triggerTextDownload(
      `monthly-report-preview-${month}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    showToast('Downloaded monthly report CSV (UI preview data)');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Reports
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Monthly overview for {formatMonthLabel(month)}.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Input
              type="month"
              aria-label="Report month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-10"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </Button>
          <Button variant="lavender" size="sm" onClick={handleExportReport}>
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Monthly payroll obligation"
          value={formatCurrency(report.totalPayrollDue)}
        />
        <StatCard
          label="Salary cleared"
          value={formatCurrency(report.totalPayrollPaid)}
          subtitle={`${report.payrollPct}% settled`}
        />
        <StatCard
          label="Salary remaining"
          value={formatCurrency(report.totalPayrollPending)}
        />
        <StatCard
          label="Advance balance"
          value={formatCurrency(report.advanceOutstanding)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Payroll progress bar */}
        <section className="space-y-4 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Payroll settlement</h2>
            <span className="text-sm font-extrabold text-brand tabular-nums">
              {report.payrollPct}%
            </span>
          </div>

          <div className="h-3.5 w-full overflow-hidden rounded-full bg-lavender">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${report.payrollPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 text-sm">
            <div className="rounded-[12px] bg-success-bg px-3.5 py-2.5">
              <p className="text-xs font-semibold text-success-text">Paid</p>
              <p className="mt-0.5 font-extrabold text-success-text tabular-nums">
                {formatCurrency(report.totalPayrollPaid)}
              </p>
            </div>
            <div className="rounded-[12px] bg-warning-bg px-3.5 py-2.5">
              <p className="text-xs font-semibold text-warning-text">Pending</p>
              <p className="mt-0.5 font-extrabold text-warning-text tabular-nums">
                {formatCurrency(report.totalPayrollPending)}
              </p>
            </div>
          </div>
        </section>

        {/* Attendance distribution */}
        <section className="space-y-4 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Attendance breakdown</h2>
            <BarChart3 className="h-4 w-4 text-brand" />
          </div>

          {[
            { label: 'Present', count: report.present, bar: 'bg-success-text' },
            { label: 'Absent', count: report.absent, bar: 'bg-danger-text' },
            { label: 'Leave', count: report.leave, bar: 'bg-brand' },
          ].map((row) => {
            const pct =
              report.totalAtt > 0
                ? Math.round((row.count / report.totalAtt) * 100)
                : 0;
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-ink">{row.label}</span>
                  <span className="text-ink-secondary tabular-nums">
                    {row.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-lavender-muted">
                  <div
                    className={`h-full rounded-full ${row.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {/* Employee Status & Department Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <h2 className="text-base font-bold text-ink">Employee status summary</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-[12px] bg-success-bg p-3">
              <p className="text-2xl font-extrabold text-success-text tabular-nums">
                {report.activeCount}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-success-text">Active</p>
            </div>
            <div className="rounded-[12px] bg-neutral-bg p-3">
              <p className="text-2xl font-extrabold text-neutral-text tabular-nums">
                {report.inactiveCount}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-neutral-text">Inactive</p>
            </div>
            <div className="rounded-[12px] bg-lavender-muted p-3">
              <p className="text-2xl font-extrabold text-ink tabular-nums">
                {report.leftCount}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-ink-secondary">Left</p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-[16px] border border-border bg-white p-5">
          <h2 className="text-base font-bold text-ink">Headcount by department</h2>
          <div className="space-y-2">
            {report.departments.map(([dept, count]) => (
              <div
                key={dept}
                className="flex items-center justify-between rounded-[12px] border border-border px-3.5 py-2.5 text-sm"
              >
                <span className="font-semibold text-ink">{dept}</span>
                <span className="font-bold text-brand tabular-nums">
                  {count} {count === 1 ? 'employee' : 'employees'}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { AttendanceStatus } from '../types';
import {
  formatLongDate,
  formatMonthLabel,
  formatShortDate,
  formatTime12h,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState, PreviewModeNotice } from '../components/ui/EmptyState';
import { FilterPills } from '../components/ui/FilterPills';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

type ViewMode = 'daily' | 'monthly';
type StatusFilter = 'all' | AttendanceStatus;

interface DraftEntry {
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  note: string;
}

export function AttendancePage() {
  const {
    employees,
    attendance,
    saveAttendanceBatch,
    referenceDate,
    settings,
  } = usePreviewStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedDate, setSelectedDate] = useState(referenceDate);
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [search, setSearch] = useState('');
  const initialStatus = (searchParams.get('status') as StatusFilter) || 'all';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    ['all', 'present', 'absent', 'leave'].includes(initialStatus)
      ? initialStatus
      : 'all',
  );
  const [markOpen, setMarkOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'active'),
    [employees],
  );

  const selectedMonth = selectedDate.slice(0, 7);

  const openMarkModal = () => {
    const initial: Record<string, DraftEntry> = {};
    for (const emp of activeEmployees) {
      const existing = attendance.find(
        (a) => a.employeeId === emp.id && a.date === selectedDate,
      );
      initial[emp.id] = {
        status: existing?.status ?? 'present',
        checkIn: existing?.checkIn ?? settings.defaultCheckIn,
        checkOut: existing?.checkOut ?? settings.defaultCheckOut,
        note: existing?.note ?? '',
      };
    }
    setDrafts(initial);
    setMarkOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'mark') {
      openMarkModal();
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, setSearchParams]);

  const dailyRecords = useMemo(() => {
    return activeEmployees.map((emp) => {
      const record = attendance.find(
        (a) => a.employeeId === emp.id && a.date === selectedDate,
      );
      return { employee: emp, record };
    });
  }, [activeEmployees, attendance, selectedDate]);

  const dailySummary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    for (const row of dailyRecords) {
      if (row.record?.status === 'present') present += 1;
      else if (row.record?.status === 'absent') absent += 1;
      else if (row.record?.status === 'leave') leave += 1;
    }
    return { present, absent, leave };
  }, [dailyRecords]);

  const filteredDaily = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dailyRecords.filter(({ employee, record }) => {
      if (statusFilter !== 'all' && record?.status !== statusFilter) return false;
      if (!q) return true;
      return (
        employee.fullName.toLowerCase().includes(q) ||
        employee.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [dailyRecords, search, statusFilter]);

  const monthlySummary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeEmployees
      .filter(
        (emp) =>
          !q ||
          emp.fullName.toLowerCase().includes(q) ||
          emp.employeeCode.toLowerCase().includes(q),
      )
      .map((emp) => {
        const recs = attendance.filter(
          (a) =>
            a.employeeId === emp.id && a.date.startsWith(selectedMonth),
        );
        const present = recs.filter((r) => r.status === 'present').length;
        const absent = recs.filter((r) => r.status === 'absent').length;
        const leave = recs.filter((r) => r.status === 'leave').length;
        return { employee: emp, present, absent, leave, total: recs.length };
      });
  }, [activeEmployees, attendance, search, selectedMonth]);

  const handleSaveBatch = () => {
    const items = activeEmployees.map((emp) => {
      const d = drafts[emp.id] ?? {
        status: 'present' as AttendanceStatus,
        checkIn: settings.defaultCheckIn,
        checkOut: settings.defaultCheckOut,
        note: '',
      };
      return {
        employeeId: emp.id,
        date: selectedDate,
        status: d.status,
        checkIn: d.status === 'present' ? d.checkIn : undefined,
        checkOut: d.status === 'present' ? d.checkOut : undefined,
        note: d.note.trim() || undefined,
      };
    });
    saveAttendanceBatch(items);
    setMarkOpen(false);
  };

  const setAllStatus = (status: AttendanceStatus) => {
    setDrafts((prev) => {
      const next: Record<string, DraftEntry> = {};
      for (const emp of activeEmployees) {
        const cur = prev[emp.id] ?? {
          status: 'present',
          checkIn: settings.defaultCheckIn,
          checkOut: settings.defaultCheckOut,
          note: '',
        };
        next[emp.id] = { ...cur, status };
      }
      return next;
    });
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header matching PDF Page 5 */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Attendance
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {viewMode === 'daily'
              ? formatLongDate(selectedDate)
              : formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="hidden lg:block">
          <Button size="lg" onClick={openMarkModal}>
            Mark attendance
          </Button>
        </div>
      </div>

      {/* Date Picker & View Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full space-y-1.5 lg:max-w-xs">
          <label
            htmlFor="attendance-date"
            className="block text-sm font-bold text-ink"
          >
            {viewMode === 'daily' ? 'Attendance date' : 'Select month'}
          </label>
          <div>
            {viewMode === 'daily' ? (
              <Input
                id="attendance-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-12"
              />
            ) : (
              <Input
                id="attendance-date"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedDate(`${e.target.value}-01`)}
                className="h-12"
              />
            )}
          </div>
        </div>

        <FilterPills<ViewMode>
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'monthly', label: 'Monthly' },
          ]}
        />
      </div>

      {/* 3-column summary counters matching PDF Page 5 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[14px] border border-border bg-white p-4">
          <p className="text-2xl font-extrabold text-ink tabular-nums">
            {viewMode === 'daily'
              ? dailySummary.present
              : monthlySummary.reduce((s, r) => s + r.present, 0)}
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-secondary">Present</p>
        </div>
        <div className="rounded-[14px] border border-border bg-white p-4">
          <p className="text-2xl font-extrabold text-ink tabular-nums">
            {viewMode === 'daily'
              ? dailySummary.absent
              : monthlySummary.reduce((s, r) => s + r.absent, 0)}
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-secondary">Absent</p>
        </div>
        <div className="rounded-[14px] border border-border bg-white p-4">
          <p className="text-2xl font-extrabold text-ink tabular-nums">
            {viewMode === 'daily'
              ? dailySummary.leave
              : monthlySummary.reduce((s, r) => s + r.leave, 0)}
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-secondary">Leave</p>
        </div>
      </div>

      {/* Mobile primary Mark attendance button matching PDF Page 5 */}
      <div className="lg:hidden">
        <Button size="lg" fullWidth onClick={openMarkModal}>
          Mark attendance
        </Button>
      </div>

      {/* Search & Status filter row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search employees by name or ID"
          className="w-full lg:max-w-md"
        />

        {viewMode === 'daily' && (
          <FilterPills<StatusFilter>
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'present', label: 'Present' },
              { value: 'absent', label: 'Absent' },
              { value: 'leave', label: 'Leave' },
            ]}
          />
        )}
      </div>

      {viewMode === 'daily' ? (
        filteredDaily.length === 0 ? (
          <EmptyState
            title="No attendance entries match"
            description="No employees match your filter for this date. Click Mark attendance to record entries manually."
            action={
              <Button variant="lavender" onClick={() => setStatusFilter('all')}>
                Show all employees
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredDaily.map(({ employee, record }) => {
              const status = record?.status;
              const detail = !record
                ? 'Not marked yet'
                : status === 'present'
                  ? record.checkIn
                    ? `${formatTime12h(record.checkIn)}${record.checkOut ? ` – ${formatTime12h(record.checkOut)}` : ''}`
                    : record.note || 'Present'
                  : status === 'absent'
                    ? record.note || 'No check-in'
                    : record.note || 'Paid leave';

              const badge =
                status === 'present'
                  ? { label: 'Present', tone: 'success' as const }
                  : status === 'absent'
                    ? { label: 'Absent', tone: 'danger' as const }
                    : status === 'leave'
                      ? { label: 'Leave', tone: 'neutral' as const }
                      : { label: 'Unmarked', tone: 'warning' as const };

              return (
                <button
                  key={employee.id}
                  type="button"
                  onClick={openMarkModal}
                  className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-3.5 text-left transition-colors hover:border-border-strong hover:bg-surface-subtle"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={employee.fullName} status={employee.status} />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-bold text-ink">
                        {employee.fullName}
                      </p>
                      <p className="truncate text-sm text-ink-secondary tabular-nums">
                        {employee.employeeCode} · {detail}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge label={badge.label} tone={badge.tone} />
                    <ChevronRight className="h-4 w-4 text-ink-muted" />
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5 text-center">Present</th>
                  <th className="px-4 py-3.5 text-center">Absent</th>
                  <th className="px-4 py-3.5 text-center">Leave</th>
                  <th className="px-5 py-3.5 text-right">Marked days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthlySummary.map((row) => (
                  <tr key={row.employee.id}>
                    <td className="px-5 py-3.5 font-bold text-ink">
                      {row.employee.fullName}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-brand tabular-nums">
                      {row.employee.employeeCode}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-success-text tabular-nums">
                      {row.present}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-danger-text tabular-nums">
                      {row.absent}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-neutral-text tabular-nums">
                      {row.leave}
                    </td>
                    <td className="px-5 py-3.5 text-right text-ink-secondary tabular-nums">
                      {row.total} days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InfoBanner>
        Attendance is manually recorded by the owner only. There are no employee
        check-ins, leave requests, or approval workflows.
      </InfoBanner>

      {/* Manual Attendance Batch Modal */}
      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title="Mark manual attendance"
        subtitle={formatShortDate(selectedDate)}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <PreviewModeNotice compact />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Active employees ({activeEmployees.length})
            </p>
            <div className="flex gap-2">
              <Button
                variant="lavender"
                size="sm"
                onClick={() => setAllStatus('present')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark all present</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAllStatus('absent')}
              >
                Mark all absent
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {activeEmployees.map((emp) => {
              const entry = drafts[emp.id] ?? {
                status: 'present' as AttendanceStatus,
                checkIn: settings.defaultCheckIn,
                checkOut: settings.defaultCheckOut,
                note: '',
              };
              const updateDraft = (patch: Partial<DraftEntry>) => {
                setDrafts((prev) => ({
                  ...prev,
                  [emp.id]: { ...entry, ...patch },
                }));
              };

              return (
                <div
                  key={emp.id}
                  className="rounded-[14px] border border-border bg-white p-3.5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-ink">{emp.fullName}</p>
                      <p className="text-xs font-semibold text-brand tabular-nums">
                        {emp.employeeCode}
                      </p>
                    </div>

                    <div className="flex gap-1.5">
                      {(['present', 'absent', 'leave'] as AttendanceStatus[]).map(
                        (st) => {
                          const active = entry.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateDraft({ status: st })}
                              className={`rounded-[10px] px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                                active
                                  ? st === 'present'
                                    ? 'bg-success-bg text-success-text ring-1 ring-success-text/20'
                                    : st === 'absent'
                                      ? 'bg-danger-bg text-danger-text ring-1 ring-danger-text/20'
                                      : 'bg-lavender text-brand ring-1 ring-brand/20'
                                  : 'border border-border bg-white text-ink-secondary hover:bg-surface-subtle'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {entry.status === 'present' ? (
                      <>
                        <Input
                          type="time"
                          aria-label={`${emp.fullName} check in`}
                          value={entry.checkIn}
                          onChange={(e) =>
                            updateDraft({ checkIn: e.target.value })
                          }
                          className="h-9 text-xs"
                        />
                        <Input
                          type="time"
                          aria-label={`${emp.fullName} check out`}
                          value={entry.checkOut}
                          onChange={(e) =>
                            updateDraft({ checkOut: e.target.value })
                          }
                          className="h-9 text-xs"
                        />
                      </>
                    ) : null}
                    <Input
                      type="text"
                      placeholder="Optional note"
                      aria-label={`${emp.fullName} note`}
                      value={entry.note}
                      onChange={(e) => updateDraft({ note: e.target.value })}
                      className={`h-9 text-xs ${
                        entry.status === 'present' ? '' : 'sm:col-span-3'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setMarkOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBatch}>
              Save attendance (preview)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

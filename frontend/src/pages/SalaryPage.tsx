import React, { useMemo, useState } from 'react';
import { ChevronRight, Wallet } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { PaymentMethod, SalaryCycleSummary } from '../types';
import {
  computeEmployeeAdvanceBalance,
  computeSalaryCycles,
} from '../utils/salaryCycle';
import {
  formatCurrency,
  formatDayMonth,
  formatMonthLabel,
  formatShortDate,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState, PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { FilterPills } from '../components/ui/FilterPills';
import { InfoBanner } from '../components/ui/InfoBanner';
import { Modal } from '../components/ui/Modal';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';

type SalaryFilter = 'all' | 'pending';

export function SalaryPage() {
  const {
    employees,
    payments,
    advances,
    recordSalaryPayment,
    referenceDate,
    settings,
  } = usePreviewStore();
  const [searchParams] = useSearchParams();

  const [cycleMonth, setCycleMonth] = useState(referenceDate.slice(0, 7));
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SalaryFilter>(
    searchParams.get('filter') === 'pending' ? 'pending' : 'all',
  );
  const [activeCycle, setActiveCycle] = useState<SalaryCycleSummary | null>(null);

  // Payment form state
  const [amount, setAmount] = useState('');
  const [advanceDeduction, setAdvanceDeduction] = useState('0');
  const [paymentDate, setPaymentDate] = useState(referenceDate);
  const [method, setMethod] = useState<PaymentMethod>(settings.defaultPaymentMethod);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const cycles = useMemo(
    () => computeSalaryCycles(employees, payments, cycleMonth),
    [cycleMonth, employees, payments],
  );

  const pendingCycles = useMemo(
    () => cycles.filter((c) => c.remaining > 0),
    [cycles],
  );

  const totalPendingAmount = useMemo(
    () => pendingCycles.reduce((sum, c) => sum + c.remaining, 0),
    [pendingCycles],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cycles.filter((c) => {
      if (filter === 'pending' && c.remaining <= 0) return false;
      if (!q) return true;
      return (
        c.employee.fullName.toLowerCase().includes(q) ||
        c.employee.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [cycles, filter, search]);

  const activeAdvanceBalance = useMemo(() => {
    if (!activeCycle) return 0;
    return Math.max(0, computeEmployeeAdvanceBalance(activeCycle.employee.id, advances));
  }, [activeCycle, advances]);

  const openPaymentModal = (cycle: SalaryCycleSummary) => {
    setActiveCycle(cycle);
    setAmount(String(cycle.remaining > 0 ? cycle.remaining : cycle.baseSalary));
    setAdvanceDeduction('0');
    setPaymentDate(referenceDate);
    setMethod(settings.defaultPaymentMethod);
    setReference('');
    setNote('');
    setFormError(null);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCycle) return;

    const amt = Number(amount);
    const ded = Number(advanceDeduction || '0');

    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Enter a valid positive payment amount.');
      return;
    }
    if (amt > activeCycle.remaining && activeCycle.remaining > 0) {
      setFormError(
        `Amount cannot exceed remaining balance (${formatCurrency(activeCycle.remaining)}).`,
      );
      return;
    }
    if (!Number.isFinite(ded) || ded < 0) {
      setFormError('Advance deduction cannot be negative.');
      return;
    }
    if (ded > activeAdvanceBalance) {
      setFormError(
        `Advance deduction cannot exceed available advance balance (${formatCurrency(activeAdvanceBalance)}).`,
      );
      return;
    }
    if (ded > amt) {
      setFormError('Advance deduction cannot exceed the payment amount.');
      return;
    }

    recordSalaryPayment({
      employeeId: activeCycle.employee.id,
      cycleMonth,
      amount: Math.round(amt),
      advanceDeduction: Math.round(ded),
      paymentDate,
      method,
      reference,
      note,
    });
    setActiveCycle(null);
  };

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Header matching PDF Page 6 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Salary
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Individual monthly cycles for each employee ({formatMonthLabel(cycleMonth)}).
          </p>
        </div>

        <div className="w-full sm:w-48">
          <Input
            type="month"
            aria-label="Select salary cycle month"
            value={cycleMonth}
            onChange={(e) => setCycleMonth(e.target.value)}
            className="h-11"
          />
        </div>
      </div>

      {/* Pending Summary Card matching PDF Page 6 */}
      <div className="rounded-[16px] border border-border bg-white p-5">
        <p className="text-[30px] font-extrabold leading-tight tracking-tight text-ink tabular-nums">
          {formatCurrency(totalPendingAmount)}
        </p>
        <p className="mt-1 text-sm text-ink-secondary">
          Pending across {pendingCycles.length}{' '}
          {pendingCycles.length === 1 ? 'employee' : 'employees'}
        </p>
      </div>

      {/* Search & Filter matching PDF Page 6 */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by employee name or ID"
          className="w-full lg:max-w-md"
        />

        <FilterPills<SalaryFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: cycles.length },
            { value: 'pending', label: 'Pending', count: pendingCycles.length },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="No salary cycles found"
          description="Try clearing your search or switching to All employees."
          action={
            <Button
              variant="lavender"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((cycle) => {
            const badge =
              cycle.status === 'paid'
                ? { label: 'Paid', tone: 'success' as const }
                : cycle.status === 'partially_paid'
                  ? { label: 'Partially paid', tone: 'warning' as const }
                  : { label: 'Pending', tone: 'warning' as const };

            const subText =
              cycle.status === 'paid'
                ? `Cycle ending ${formatDayMonth(cycle.dueDate)} · ${formatCurrency(cycle.totalPaid)} paid`
                : `Due ${formatShortDate(cycle.dueDate)} · ${formatCurrency(cycle.remaining)} remaining`;

            return (
              <button
                key={cycle.employee.id}
                type="button"
                onClick={() => openPaymentModal(cycle)}
                className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4 text-left transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={cycle.employee.fullName} status={cycle.employee.status} />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-ink">
                      {cycle.employee.fullName}
                    </p>
                    <p className="text-sm text-ink-secondary tabular-nums">
                      {subText}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-brand tabular-nums">
                      {cycle.employee.employeeCode} · Base{' '}
                      {formatCurrency(cycle.baseSalary)}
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
      )}

      {/* Callout banner verbatim from PDF Page 6 */}
      <InfoBanner>
        Due dates follow each employee&apos;s salary start day. Shorter months
        use their last valid day.
      </InfoBanner>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(activeCycle)}
        onClose={() => setActiveCycle(null)}
        title={
          activeCycle
            ? `Salary cycle · ${activeCycle.employee.fullName}`
            : 'Salary cycle'
        }
        subtitle={
          activeCycle
            ? `${activeCycle.employee.employeeCode} · Due ${formatShortDate(activeCycle.dueDate)}`
            : ''
        }
      >
        {activeCycle && (
          <form onSubmit={handleRecordPayment} className="space-y-4" noValidate>
            <PreviewModeNotice compact />

            <div className="grid grid-cols-3 gap-2.5 rounded-[12px] bg-lavender-muted p-3 text-center">
              <div>
                <p className="text-[11px] font-semibold text-ink-muted">Base</p>
                <p className="text-sm font-bold text-ink tabular-nums">
                  {formatCurrency(activeCycle.baseSalary)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-ink-muted">Paid</p>
                <p className="text-sm font-bold text-success-text tabular-nums">
                  {formatCurrency(activeCycle.totalPaid)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-ink-muted">Remaining</p>
                <p className="text-sm font-bold text-warning-text tabular-nums">
                  {formatCurrency(activeCycle.remaining)}
                </p>
              </div>
            </div>

            {activeCycle.remaining <= 0 ? (
              <div className="rounded-[12px] bg-success-bg p-3.5 text-sm font-semibold text-success-text">
                This monthly salary cycle is fully paid.
              </div>
            ) : (
              <>
                {formError && (
                  <p
                    role="alert"
                    className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
                  >
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label={`Payment amount (${appConfig.currencySymbol})`}
                    htmlFor="pay-amount"
                    required
                  >
                    <Input
                      id="pay-amount"
                      type="number"
                      min={1}
                      max={activeCycle.remaining}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </Field>

                  <Field
                    label={`Advance deduction (${appConfig.currencySymbol})`}
                    htmlFor="pay-deduction"
                    hint={`Available advance: ${formatCurrency(activeAdvanceBalance)}`}
                  >
                    <Input
                      id="pay-deduction"
                      type="number"
                      min={0}
                      max={activeAdvanceBalance}
                      value={advanceDeduction}
                      onChange={(e) => setAdvanceDeduction(e.target.value)}
                    />
                  </Field>

                  <Field label="Payment date" htmlFor="pay-date" required>
                    <Input
                      id="pay-date"
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </Field>

                  <Field label="Payment method" htmlFor="pay-method">
                    <Select
                      id="pay-method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="upi">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="cheque">Cheque</option>
                    </Select>
                  </Field>
                </div>

                <Field label="Reference / transaction ID" htmlFor="pay-ref">
                  <Input
                    id="pay-ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Optional UTR / receipt reference"
                  />
                </Field>

                <Field label="Note" htmlFor="pay-note">
                  <Input
                    id="pay-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional payment note"
                  />
                </Field>

                <div className="flex items-center justify-between rounded-[12px] bg-lavender px-4 py-3">
                  <span className="text-sm font-semibold text-ink">
                    Net payout to employee
                  </span>
                  <span className="text-lg font-extrabold text-brand tabular-nums">
                    {formatCurrency(
                      Math.max(0, Number(amount || 0) - Number(advanceDeduction || 0)),
                    )}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setActiveCycle(null)}>
                Close
              </Button>
              {activeCycle.remaining > 0 && (
                <Button type="submit">Record payment (preview)</Button>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

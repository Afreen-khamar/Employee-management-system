import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, HandCoins, Plus } from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { AdvanceTransactionType, PaymentMethod } from '../types';
import { computeEmployeeAdvanceBalance } from '../utils/salaryCycle';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState, PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { FilterPills } from '../components/ui/FilterPills';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

type TxFilter = 'all' | AdvanceTransactionType;

export function AdvancesPage() {
  const {
    employees,
    advances,
    recordAdvanceTransaction,
    referenceDate,
    settings,
  } = usePreviewStore();

  const [filter, setFilter] = useState<TxFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [txType, setTxType] = useState<AdvanceTransactionType>('advance');
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(referenceDate);
  const [method, setMethod] = useState<PaymentMethod>(settings.defaultPaymentMethod);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => {
    const totalDisbursed = advances
      .filter((t) => t.type === 'advance')
      .reduce((s, t) => s + t.amount, 0);
    const totalRepaid = advances
      .filter((t) => t.type === 'repayment')
      .reduce((s, t) => s + t.amount, 0);
    const outstanding = Math.max(0, totalDisbursed - totalRepaid);
    return { totalDisbursed, totalRepaid, outstanding };
  }, [advances]);

  const employeeBalances = useMemo(
    () =>
      employees
        .map((emp) => ({
          employee: emp,
          balance: computeEmployeeAdvanceBalance(emp.id, advances),
        }))
        .filter((row) => row.balance > 0),
    [advances, employees],
  );

  const filteredTx = useMemo(
    () =>
      advances
        .filter((t) => filter === 'all' || t.type === filter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [advances, filter],
  );

  const openModal = (type: AdvanceTransactionType, preselectedEmployeeId?: string) => {
    setTxType(type);
    setEmployeeId(preselectedEmployeeId ?? employees[0]?.id ?? '');
    setAmount('');
    setDate(referenceDate);
    setMethod(settings.defaultPaymentMethod);
    setReason('');
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!employeeId) {
      setError('Select an employee.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    if (txType === 'repayment') {
      const currentBal = computeEmployeeAdvanceBalance(employeeId, advances);
      if (num > currentBal) {
        setError(
          `Repayment exceeds current advance balance (${formatCurrency(Math.max(0, currentBal))}).`,
        );
        return;
      }
    }

    recordAdvanceTransaction({
      employeeId,
      type: txType,
      amount: Math.round(num),
      date,
      method,
      reason,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Salary Advances
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track advances issued and repayments collected or deducted.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="lavender" onClick={() => openModal('repayment')}>
            <ArrowDownLeft className="h-4 w-4" />
            <span>Record repayment</span>
          </Button>
          <Button onClick={() => openModal('advance')}>
            <Plus className="h-4 w-4" />
            <span>Issue advance</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total advances issued"
          value={formatCurrency(summary.totalDisbursed)}
          icon={<ArrowUpRight className="h-5 w-5" />}
        />
        <StatCard
          label="Total repaid / deducted"
          value={formatCurrency(summary.totalRepaid)}
          icon={<ArrowDownLeft className="h-5 w-5" />}
        />
        <StatCard
          label="Outstanding balance"
          value={formatCurrency(summary.outstanding)}
          icon={<HandCoins className="h-5 w-5" />}
        />
      </div>

      {/* Outstanding balances per employee */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Active balances by employee</h2>
        {employeeBalances.length === 0 ? (
          <EmptyState
            title="No pending advance balances"
            description="All issued salary advances have been fully repaid."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {employeeBalances.map(({ employee, balance }) => (
              <div
                key={employee.id}
                className="flex flex-col justify-between gap-3 rounded-[14px] border border-border bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={employee.fullName} status={employee.status} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink">
                        {employee.fullName}
                      </p>
                      <p className="text-xs font-semibold text-brand tabular-nums">
                        {employee.employeeCode}
                      </p>
                    </div>
                  </div>
                  <StatusBadge label={formatCurrency(balance)} tone="warning" />
                </div>

                <Button
                  variant="lavender"
                  size="sm"
                  fullWidth
                  onClick={() => openModal('repayment', employee.id)}
                >
                  Record repayment
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ledger */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-ink">Advance & repayment ledger</h2>
          <FilterPills<TxFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'advance', label: 'Advances' },
              { value: 'repayment', label: 'Repayments' },
            ]}
          />
        </div>

        <div className="space-y-2.5">
          {filteredTx.map((tx) => {
            const emp = employees.find((e) => e.id === tx.employeeId);
            const isAdvance = tx.type === 'advance';
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${
                      isAdvance
                        ? 'bg-warning-bg text-warning-text'
                        : 'bg-success-bg text-success-text'
                    }`}
                  >
                    {isAdvance ? (
                      <ArrowUpRight className="h-5 w-5" />
                    ) : (
                      <ArrowDownLeft className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-ink">
                      {emp?.fullName ?? 'Employee'}{' '}
                      <span className="text-xs font-semibold text-brand tabular-nums">
                        ({emp?.employeeCode ?? '—'})
                      </span>
                    </p>
                    <p className="truncate text-sm text-ink-secondary">
                      {formatShortDate(tx.date)} · {formatPaymentMethod(tx.method)}
                      {tx.reason ? ` · ${tx.reason}` : ''}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p
                    className={`text-sm font-extrabold tabular-nums ${
                      isAdvance ? 'text-warning-text' : 'text-success-text'
                    }`}
                  >
                    {isAdvance ? '+' : '−'}
                    {formatCurrency(tx.amount)}
                  </p>
                  <p className="text-[11px] font-semibold uppercase text-ink-muted">
                    {tx.type}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={txType === 'advance' ? 'Issue salary advance' : 'Record repayment'}
        subtitle="Preview transaction entry"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <PreviewModeNotice compact />
          {error && (
            <p
              role="alert"
              className="rounded-[12px] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-text"
            >
              {error}
            </p>
          )}

          <Field label="Employee" htmlFor="adv-emp" required>
            <Select
              id="adv-emp"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={`Amount (${appConfig.currencySymbol})`}
              htmlFor="adv-amount"
              required
            >
              <Input
                id="adv-amount"
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Date" htmlFor="adv-date" required>
              <Input
                id="adv-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Payment method" htmlFor="adv-method">
            <Select
              id="adv-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            >
              <option value="bank_transfer">Bank transfer</option>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
            </Select>
          </Field>

          <Field label="Reason / note" htmlFor="adv-reason">
            <Input
              id="adv-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note"
            />
          </Field>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {txType === 'advance'
                ? 'Issue advance (preview)'
                : 'Record repayment (preview)'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

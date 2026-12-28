import { useMemo, useState } from 'react';
import { Download, Printer, ReceiptText } from 'lucide-react';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { PaymentMethod, SalaryPayment } from '../types';
import { buildCsv, triggerTextDownload } from '../utils/salaryCycle';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '../utils/format';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

export function PayrollHistoryPage() {
  const { employees, payments, showToast } = usePreviewStore();
  const [monthFilter, setMonthFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [receiptPayment, setReceiptPayment] = useState<SalaryPayment | null>(null);

  const filtered = useMemo(() => {
    return payments
      .filter((p) => {
        if (monthFilter && p.cycleMonth !== monthFilter) return false;
        if (methodFilter !== 'all' && p.method !== methodFilter) return false;
        return true;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [methodFilter, monthFilter, payments]);

  const totals = useMemo(
    () => ({
      gross: filtered.reduce((s, p) => s + p.amount, 0),
      deducted: filtered.reduce((s, p) => s + p.advanceDeduction, 0),
      net: filtered.reduce((s, p) => s + p.netPaid, 0),
    }),
    [filtered],
  );

  const handleExportCsv = () => {
    const csv = buildCsv(
      [
        'Reference',
        'Employee Code',
        'Employee Name',
        'Cycle Month',
        'Payment Date',
        'Method',
        'Gross Amount',
        'Advance Deduction',
        'Net Paid',
      ],
      filtered.map((p) => {
        const emp = employees.find((e) => e.id === p.employeeId);
        return [
          p.reference ?? '',
          emp?.employeeCode ?? '',
          emp?.fullName ?? '',
          p.cycleMonth,
          p.paymentDate,
          formatPaymentMethod(p.method),
          p.amount,
          p.advanceDeduction,
          p.netPaid,
        ];
      }),
    );
    triggerTextDownload(
      `payroll-history-preview-${monthFilter || 'all'}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    showToast('Downloaded payroll history CSV (UI preview data)');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
            Payroll History
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Historical salary payouts, advance deductions, and payment receipts.
          </p>
        </div>

        <Button variant="lavender" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          <span>Export CSV (preview)</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Gross salary cleared"
          value={formatCurrency(totals.gross)}
        />
        <StatCard
          label="Advance deductions"
          value={formatCurrency(totals.deducted)}
        />
        <StatCard
          label="Net disbursed"
          value={formatCurrency(totals.net)}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="sm:w-48">
          <Input
            type="month"
            aria-label="Filter by month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          />
        </div>
        <div className="sm:w-48">
          <Select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as 'all' | PaymentMethod)
            }
          >
            <option value="all">All methods</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
          </Select>
        </div>
        {(monthFilter || methodFilter !== 'all') && (
          <Button
            variant="ghost"
            onClick={() => {
              setMonthFilter('');
              setMethodFilter('all');
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="No salary payments match"
          description="Try clearing the month or payment method filter."
        />
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Cycle</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5 text-right">Net Paid</th>
                  <th className="px-5 py-3.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => {
                  const emp = employees.find((e) => e.id === p.employeeId);
                  return (
                    <tr key={p.id} className="hover:bg-surface-subtle/60">
                      <td className="whitespace-nowrap px-5 py-3.5 text-ink-secondary tabular-nums">
                        {formatShortDate(p.paymentDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-ink">{emp?.fullName ?? 'Employee'}</p>
                        <p className="text-xs font-semibold text-brand tabular-nums">
                          {emp?.employeeCode ?? '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge label={p.cycleMonth} tone="brand" />
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        {formatPaymentMethod(p.method)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-success-text tabular-nums">
                        {formatCurrency(p.netPaid)}
                        {p.advanceDeduction > 0 && (
                          <span className="block text-[11px] font-normal text-ink-muted">
                            -{formatCurrency(p.advanceDeduction)} advance
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="lavender"
                          size="sm"
                          onClick={() => setReceiptPayment(p)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title="Salary payment receipt"
        subtitle="Preview receipt (not issued by backend)"
        maxWidthClass="max-w-md"
      >
        {receiptPayment && (() => {
          const emp = employees.find((e) => e.id === receiptPayment.employeeId);
          return (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-[14px] border border-border bg-surface-subtle p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Reference</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {receiptPayment.reference || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Employee</span>
                  <span className="font-bold text-ink">
                    {emp?.fullName} ({emp?.employeeCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Salary cycle</span>
                  <span className="font-semibold text-ink">{receiptPayment.cycleMonth}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Payment date</span>
                  <span className="font-semibold text-ink">
                    {formatShortDate(receiptPayment.paymentDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Method</span>
                  <span className="font-semibold text-ink">
                    {formatPaymentMethod(receiptPayment.method)}
                  </span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between">
                  <span className="text-ink-muted">Gross salary cleared</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatCurrency(receiptPayment.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Advance deducted</span>
                  <span className="font-semibold text-warning-text tabular-nums">
                    −{formatCurrency(receiptPayment.advanceDeduction)}
                  </span>
                </div>
                <div className="flex justify-between text-base">
                  <span className="font-bold text-ink">Net paid</span>
                  <span className="font-extrabold text-brand tabular-nums">
                    {formatCurrency(receiptPayment.netPaid)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" />
                  <span>Print</span>
                </Button>
                <Button onClick={() => setReceiptPayment(null)}>Done</Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

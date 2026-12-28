import React from 'react';
import { Info } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-border-strong bg-surface-subtle px-6 py-10 text-center">
      <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-lavender text-brand">
        {icon ?? <Info className="h-5 w-5" />}
      </div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PreviewModeNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`no-print flex items-start gap-2 rounded-[12px] border border-border bg-lavender-muted text-ink-secondary ${
        compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs'
      }`}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
      <span>
        <strong className="font-semibold text-ink">UI Preview Mode:</strong>{' '}
        Changes update this session in memory only. Real employee and payroll
        data will be saved once Node.js, Express, and SQLite are connected.
      </span>
    </div>
  );
}

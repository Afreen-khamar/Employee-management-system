import {
  BarChart3,
  Bell,
  ChevronRight,
  HandCoins,
  LogOut,
  ReceiptText,
  Settings,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import { PreviewModeNotice } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

const MORE_LINKS = [
  {
    to: '/advances',
    label: 'Salary advances',
    description: 'Issue advances and record repayments',
    icon: HandCoins,
  },
  {
    to: '/payroll',
    label: 'Payroll history',
    description: 'Past payouts, receipts, and CSV exports',
    icon: ReceiptText,
  },
  {
    to: '/reports',
    label: 'Reports',
    description: 'Attendance, payroll, and headcount summaries',
    icon: BarChart3,
  },
  {
    to: '/notifications',
    label: 'Notifications',
    description: 'Reminders and preview activity updates',
    icon: Bell,
  },
  {
    to: '/settings',
    label: 'Settings & backup',
    description: 'Workspace defaults, password, and local backups',
    icon: Settings,
  },
];

export function MorePage() {
  const { unreadCount, signOut, settings } = usePreviewStore();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
          More
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {settings.ownerDisplayName} · {settings.ownerEmail}
        </p>
      </div>

      <PreviewModeNotice />

      <div className="space-y-3">
        {MORE_LINKS.map((item) => {
          const Icon = item.icon;
          const isNotifications = item.to === '/notifications';
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4 transition-colors hover:border-border-strong hover:bg-surface-subtle"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand">
                  <Icon className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-ink">
                    {item.label}
                  </p>
                  <p className="truncate text-sm text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isNotifications && unreadCount > 0 && (
                  <StatusBadge label={`${unreadCount} unread`} tone="warning" />
                )}
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </div>
            </Link>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-border bg-white text-sm font-semibold text-danger-text transition-colors hover:bg-danger-bg"
      >
        <LogOut className="h-4 w-4" />
        <span>Sign out</span>
      </button>

      <p className="text-center text-xs text-ink-muted">
        {settings.appDisplayName} · {appConfig.version}
      </p>
    </div>
  );
}

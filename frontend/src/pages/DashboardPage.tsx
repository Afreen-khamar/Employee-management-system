import { useMemo } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  CalendarX,
  ChevronRight,
  HandCoins,
  Plus,
  ReceiptText,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePreviewStore } from '../context/PreviewStoreContext';
import {
  computeEmployeeAdvanceBalance,
  computeSalaryCycles,
} from '../utils/salaryCycle';
import { formatBannerDate, formatCurrency } from '../utils/format';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const {
    employees,
    attendance,
    payments,
    advances,
    notifications,
    referenceDate,
    settings,
  } = usePreviewStore();

  const cycleMonth = referenceDate.slice(0, 7);

  const metrics = useMemo(() => {
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e) => e.status === 'active').length;
    const inactiveEmployees = employees.filter((e) => e.status === 'inactive').length;
    const leftEmployees = employees.filter((e) => e.status === 'left').length;

    const todayAttendance = attendance.filter((a) => a.date === referenceDate);
    const presentToday = todayAttendance.filter((a) => a.status === 'present').length;
    const absentToday = todayAttendance.filter((a) => a.status === 'absent').length;

    const cycles = computeSalaryCycles(employees, payments, cycleMonth);
    const salaryPending = cycles.reduce((sum, c) => sum + c.remaining, 0);

    const advanceOutstanding = employees.reduce(
      (sum, emp) => sum + Math.max(0, computeEmployeeAdvanceBalance(emp.id, advances)),
      0,
    );

    return {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      leftEmployees,
      presentToday,
      absentToday,
      salaryPending,
      advanceOutstanding,
    };
  }, [advances, attendance, cycleMonth, employees, payments, referenceDate]);

  const topNotification = notifications.find((n) => n.unread) ?? notifications[0];
  const recentActivity = notifications.filter((n) => !n.unread).slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Greeting Banner matching PDF Page 2 */}
      <section className="hero-gradient rounded-[20px] p-6 text-white lg:flex lg:items-center lg:justify-between lg:p-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/80">
            {formatBannerDate(referenceDate)}
          </p>
          <h1 className="mt-2.5 text-[28px] font-extrabold tracking-tight lg:text-[34px]">
            Good morning, {settings.ownerDisplayName}
          </h1>
          <p className="mt-1.5 text-sm text-white/85 lg:text-base">
            Here&apos;s what needs your attention today.
          </p>
        </div>

        <div className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-white/15 text-white lg:mt-0 lg:h-14 lg:w-14">
          <ShieldCheck className="h-6 w-6 lg:h-7 lg:w-7" strokeWidth={2} />
        </div>
      </section>

      {/* Quick actions matching PDF Page 2 layout (adapted to confirmed scope) */}
      <section className="space-y-3">
        <h2 className="text-[18px] font-bold tracking-tight text-ink">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            to="/employees?action=add"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-lavender px-3 text-sm font-semibold text-brand transition-colors hover:bg-lavender-hover"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span className="truncate">Add employee</span>
          </Link>

          <Link
            to="/attendance?action=mark"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-brand px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">Mark attendance</span>
          </Link>

          <Link
            to="/salary"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-lavender px-3 text-sm font-semibold text-brand transition-colors hover:bg-lavender-hover"
          >
            <Wallet className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">Manage salary</span>
          </Link>

          <Link
            to="/reports"
            className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-lavender px-3 text-sm font-semibold text-brand transition-colors hover:bg-lavender-hover"
          >
            <BarChart3 className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span className="truncate">View reports</span>
          </Link>
        </div>
      </section>

      {/* At a glance KPI grid (2x4 mobile, 4x2 desktop) matching PDF Page 2 */}
      <section className="space-y-3">
        <h2 className="text-[18px] font-bold tracking-tight text-ink">
          At a glance
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            value={metrics.totalEmployees}
            label="Total employees"
            icon={<Users className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees"
            compact
          />
          <StatCard
            value={metrics.activeEmployees}
            label="Active employees"
            icon={<UserCheck className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees?status=active"
            compact
          />
          <StatCard
            value={metrics.inactiveEmployees}
            label="Inactive employees"
            icon={<UserMinus className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees?status=inactive"
            compact
          />
          <StatCard
            value={metrics.leftEmployees}
            label="Left employees"
            icon={<Users className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/employees?status=left"
            compact
          />
          <StatCard
            value={metrics.presentToday}
            label="Present today"
            icon={<CalendarCheck className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/attendance?status=present"
            compact
          />
          <StatCard
            value={metrics.absentToday}
            label="Absent today"
            icon={<CalendarX className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/attendance?status=absent"
            compact
          />
          <StatCard
            value={formatCurrency(metrics.advanceOutstanding)}
            label="Advances pending"
            icon={<HandCoins className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/advances"
            compact
          />
          <StatCard
            value={formatCurrency(metrics.salaryPending)}
            label="Salary pending"
            icon={<Wallet className="h-[18px] w-[18px]" strokeWidth={1.9} />}
            to="/salary?filter=pending"
            compact
          />
        </div>
      </section>

      {/* Bottom two sections: Notifications preview + Recent activity (side by side on desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Notifications preview matching PDF Page 2 */}
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold tracking-tight text-ink">
            Notifications
          </h2>

          {topNotification ? (
            <Link
              to={topNotification.targetPath ?? '/notifications'}
              className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4 transition-colors hover:border-border-strong hover:bg-surface-subtle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand">
                  <Bell className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-ink">
                    {topNotification.title}
                  </p>
                  <p className="truncate text-sm text-ink-secondary">
                    {topNotification.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {topNotification.unread && (
                  <StatusBadge label="Unread" tone="warning" />
                )}
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </div>
            </Link>
          ) : null}

          <Link
            to="/notifications"
            className="flex h-11 w-full items-center justify-center rounded-[12px] border border-border bg-white text-sm font-semibold text-brand transition-colors hover:border-border-strong hover:bg-surface-subtle"
          >
            All notifications
          </Link>
        </section>

        {/* Recent activity matching PDF Page 2 */}
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold tracking-tight text-ink">
            Recent activity
          </h2>

          <div className="space-y-3">
            {recentActivity.map((item, idx) => (
              <Link
                key={item.id}
                to={item.targetPath ?? '/notifications'}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4 transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-lavender text-brand">
                    {idx === 0 ? (
                      <ReceiptText className="h-5 w-5" strokeWidth={1.9} />
                    ) : (
                      <Calendar className="h-5 w-5" strokeWidth={1.9} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-ink">
                      {item.title}
                    </p>
                    <p className="truncate text-sm text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

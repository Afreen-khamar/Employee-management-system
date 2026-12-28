import { LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { appConfig } from '../../config/appConfig';
import { usePreviewStore } from '../../context/PreviewStoreContext';
import { AppLogo } from '../ui/AppLogo';
import { DESKTOP_NAV_ITEMS } from './navConfig';

export function Sidebar() {
  const { unreadCount, signOut, settings } = usePreviewStore();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  const renderGroup = (
    section: 'main' | 'finance' | 'admin',
    title?: string,
  ) => {
    const items = DESKTOP_NAV_ITEMS.filter((i) => i.section === section);
    return (
      <div className="space-y-1">
        {title && (
          <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {title}
          </p>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isNotifications = item.to === '/notifications';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-[12px] px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-lavender text-brand'
                    : 'text-ink-secondary hover:bg-lavender-muted hover:text-ink'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                <span>{item.label}</span>
              </span>
              {isNotifications && unreadCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-warning-bg px-1.5 py-0.5 text-[11px] font-bold text-warning-text tabular-nums">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>
    );
  };

  return (
    <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[272px] lg:flex-col lg:border-r lg:border-border lg:bg-white">
      {/* Brand header */}
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <AppLogo size="md" />
        <div className="min-w-0">
          <p className="text-[14px] font-extrabold leading-snug text-ink">
            {settings.appDisplayName}
          </p>
          <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            {settings.workspaceSubtitle}
          </p>
        </div>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {renderGroup('main')}
        {renderGroup('finance', 'Payroll & Finance')}
        {renderGroup('admin', 'Administration')}
      </nav>

      {/* Owner footer */}
      <div className="space-y-3 border-t border-border p-4">
        <div className="rounded-[12px] bg-lavender-muted px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-ink">
              {settings.ownerDisplayName}
            </span>
            <span className="rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand">
              {appConfig.accessLabel}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-ink-muted">
            {settings.ownerEmail}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[12px] border border-border bg-white text-sm font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}

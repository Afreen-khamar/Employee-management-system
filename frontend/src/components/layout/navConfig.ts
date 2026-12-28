import {
  BarChart3,
  Bell,
  CalendarCheck,
  HandCoins,
  Home,
  MoreHorizontal,
  ReceiptText,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  mobileLabel?: string;
  icon: LucideIcon;
  section?: 'main' | 'finance' | 'admin';
  exact?: boolean;
}

export const DESKTOP_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, section: 'main', exact: true },
  { to: '/employees', label: 'Employees', icon: Users, section: 'main' },
  {
    to: '/attendance',
    label: 'Attendance',
    icon: CalendarCheck,
    section: 'main',
  },
  { to: '/salary', label: 'Salary', icon: Wallet, section: 'finance' },
  { to: '/advances', label: 'Advances', icon: HandCoins, section: 'finance' },
  {
    to: '/payroll',
    label: 'Payroll History',
    icon: ReceiptText,
    section: 'finance',
  },
  { to: '/reports', label: 'Reports', icon: BarChart3, section: 'admin' },
  { to: '/notifications', label: 'Notifications', icon: Bell, section: 'admin' },
  {
    to: '/settings',
    label: 'Settings & Backup',
    icon: Settings,
    section: 'admin',
  },
];

export const MOBILE_BOTTOM_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/salary', label: 'Salary', icon: Wallet },
  { to: '/more', label: 'More', icon: MoreHorizontal },
];

export const MORE_ROUTE_PREFIXES = [
  '/more',
  '/notifications',
  '/advances',
  '/payroll',
  '/reports',
  '/settings',
];

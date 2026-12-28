import React from 'react';
import { Toast } from '../ui/Toast';
import { AppHeader } from './AppHeader';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: React.ReactNode;
  showBack?: boolean;
  backTo?: string;
}

export function AppShell({ children, showBack = false, backTo }: AppShellProps) {
  return (
    <div className="min-h-screen bg-lavender-muted/60 lg:bg-surface-subtle">
      <Sidebar />

      <div className="flex min-h-screen flex-col lg:pl-[272px]">
        <AppHeader showBack={showBack} backTo={backTo} />

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 lg:max-w-[1200px] lg:px-8 lg:pb-12 lg:pt-7">
          {children}
        </main>
      </div>

      <BottomNav />
      <Toast />
    </div>
  );
}

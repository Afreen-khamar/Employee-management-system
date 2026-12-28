import React, { useState } from 'react';
import { DatabaseBackup, Download, KeyRound, ShieldCheck, Upload } from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { PaymentMethod } from '../types';
import { triggerTextDownload } from '../utils/salaryCycle';
import { Button } from '../components/ui/Button';
import { PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { InfoBanner } from '../components/ui/InfoBanner';

export function SettingsPage() {
  const { settings, updateSettings, exportBackupSnapshot, showToast } =
    usePreviewStore();

  const [appDisplayName, setAppDisplayName] = useState(settings.appDisplayName);
  const [workspaceSubtitle, setWorkspaceSubtitle] = useState(
    settings.workspaceSubtitle,
  );
  const [ownerDisplayName, setOwnerDisplayName] = useState(
    settings.ownerDisplayName,
  );
  const [ownerEmail, setOwnerEmail] = useState(settings.ownerEmail);
  const [defaultCheckIn, setDefaultCheckIn] = useState(settings.defaultCheckIn);
  const [defaultCheckOut, setDefaultCheckOut] = useState(
    settings.defaultCheckOut,
  );
  const [defaultSalaryStartDay, setDefaultSalaryStartDay] = useState(
    String(settings.defaultSalaryStartDay),
  );
  const [defaultPaymentMethod, setDefaultPaymentMethod] =
    useState<PaymentMethod>(settings.defaultPaymentMethod);

  // Password change preview form
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMessage, setPwMessage] = useState<{
    type: 'error' | 'info';
    text: string;
  } | null>(null);

  const [backupFileNote, setBackupFileNote] = useState<string | null>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const startDay = Math.min(31, Math.max(1, Number(defaultSalaryStartDay) || 1));
    updateSettings({
      appDisplayName: appDisplayName.trim() || appConfig.appName,
      workspaceSubtitle:
        workspaceSubtitle.trim() || appConfig.workspaceSubtitle,
      ownerDisplayName: ownerDisplayName.trim() || appConfig.ownerDisplayName,
      ownerEmail: ownerEmail.trim() || appConfig.ownerEmailPlaceholder,
      defaultCheckIn,
      defaultCheckOut,
      defaultSalaryStartDay: startDay,
      defaultPaymentMethod,
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
      setPwMessage({ type: 'error', text: 'Please fill in all password fields.' });
      return;
    }
    if (newPw.length < 8) {
      setPwMessage({
        type: 'error',
        text: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMessage({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }
    setPwMessage({
      type: 'info',
      text: 'UI Preview only: Owner password hashing and storage will run on the Node.js + Express + SQLite backend.',
    });
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
  };

  const handleExportBackup = () => {
    const json = exportBackupSnapshot();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(
      `ems-preview-backup-${dateStamp}.json`,
      json,
      'application/json',
    );
    showToast('Exported JSON snapshot (UI preview data only)');
  };

  const handleValidateBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.employees)) {
          setBackupFileNote(
            'Selected JSON file does not match the expected backup snapshot format.',
          );
          return;
        }
        setBackupFileNote(
          `Valid backup snapshot detected (${parsed.employees.length} employee records). Real restore will run through the SQLite backend once connected.`,
        );
      } catch {
        setBackupFileNote('Could not parse JSON file. Select a valid backup export.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
          Settings &amp; Backup
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure workspace defaults, owner security, and local backup snapshots.
        </p>
      </div>

      <PreviewModeNotice />

      {/* Workspace & Defaults */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-5 rounded-[16px] border border-border bg-white p-5 lg:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink">Workspace configuration</h2>
            <p className="text-xs text-ink-secondary">
              Central default name is defined in{' '}
              <code className="rounded bg-lavender-muted px-1 py-0.5 font-mono text-[11px] text-brand">
                src/config/appConfig.ts
              </code>
              .
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Application name" htmlFor="set-appname">
            <Input
              id="set-appname"
              value={appDisplayName}
              onChange={(e) => setAppDisplayName(e.target.value)}
            />
          </Field>
          <Field label="Workspace subtitle" htmlFor="set-subtitle">
            <Input
              id="set-subtitle"
              value={workspaceSubtitle}
              onChange={(e) => setWorkspaceSubtitle(e.target.value)}
            />
          </Field>
          <Field label="Owner display name" htmlFor="set-owner">
            <Input
              id="set-owner"
              value={ownerDisplayName}
              onChange={(e) => setOwnerDisplayName(e.target.value)}
            />
          </Field>
          <Field label="Owner email" htmlFor="set-email">
            <Input
              id="set-email"
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
            />
          </Field>
          <Field label="Default check-in time" htmlFor="set-in">
            <Input
              id="set-in"
              type="time"
              value={defaultCheckIn}
              onChange={(e) => setDefaultCheckIn(e.target.value)}
            />
          </Field>
          <Field label="Default check-out time" htmlFor="set-out">
            <Input
              id="set-out"
              type="time"
              value={defaultCheckOut}
              onChange={(e) => setDefaultCheckOut(e.target.value)}
            />
          </Field>
          <Field
            label="Default salary start day (1–31)"
            htmlFor="set-salary-day"
          >
            <Input
              id="set-salary-day"
              type="number"
              min={1}
              max={31}
              value={defaultSalaryStartDay}
              onChange={(e) => setDefaultSalaryStartDay(e.target.value)}
            />
          </Field>
          <Field label="Default payment method" htmlFor="set-method">
            <Select
              id="set-method"
              value={defaultPaymentMethod}
              onChange={(e) =>
                setDefaultPaymentMethod(e.target.value as PaymentMethod)
              }
            >
              <option value="bank_transfer">Bank transfer</option>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
            </Select>
          </Field>
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit">Apply settings (preview)</Button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Owner Password Change */}
        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-[16px] border border-border bg-white p-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Owner password</h2>
              <p className="text-xs text-ink-secondary">
                Single owner account security
              </p>
            </div>
          </div>

          {pwMessage && (
            <div
              className={`rounded-[12px] px-3.5 py-2.5 text-sm font-medium ${
                pwMessage.type === 'error'
                  ? 'bg-danger-bg text-danger-text'
                  : 'bg-lavender text-ink'
              }`}
            >
              {pwMessage.text}
            </div>
          )}

          <Field label="Current password" htmlFor="pw-current">
            <Input
              id="pw-current"
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
            />
          </Field>
          <Field label="New password" htmlFor="pw-new">
            <Input
              id="pw-new"
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm">
            <Input
              id="pw-confirm"
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
            />
          </Field>

          <Button type="submit" variant="lavender" fullWidth>
            Update password (preview)
          </Button>
        </form>

        {/* Local Backup & Restore */}
        <section className="space-y-4 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <DatabaseBackup className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Local backup &amp; restore</h2>
              <p className="text-xs text-ink-secondary">
                Future SQLite database backup interface
              </p>
            </div>
          </div>

          <InfoBanner>
            Employee IDs automatically follow the{' '}
            <strong>{appConfig.employeeIdPrefix}-0001</strong> format. Backend API
            target: <code className="font-mono text-xs">{appConfig.apiBaseUrl}</code>
          </InfoBanner>

          <div className="space-y-2.5">
            <Button onClick={handleExportBackup} fullWidth>
              <Download className="h-4 w-4" />
              <span>Export JSON snapshot (preview)</span>
            </Button>

            <label className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-border bg-white text-sm font-semibold text-brand transition-colors hover:border-border-strong hover:bg-surface-subtle">
              <Upload className="h-4 w-4" />
              <span>Validate backup file (.json)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleValidateBackupFile}
                className="sr-only"
              />
            </label>
          </div>

          {backupFileNote && (
            <p className="rounded-[12px] bg-lavender-muted px-3.5 py-2.5 text-xs font-medium text-ink">
              {backupFileNote}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

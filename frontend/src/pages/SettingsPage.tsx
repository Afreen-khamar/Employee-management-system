import React, { useRef, useState } from 'react';
import {
  Building2,
  DatabaseBackup,
  Download,
  Hash,
  KeyRound,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { appConfig } from '../config/appConfig';
import { usePreviewStore } from '../context/PreviewStoreContext';
import type { PaymentMethod } from '../types';
import { generateNextEmployeeCode } from '../utils/idGenerator';
import { triggerTextDownload } from '../utils/salaryCycle';
import { AppLogo } from '../components/ui/AppLogo';
import { Button } from '../components/ui/Button';
import { PreviewModeNotice } from '../components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '../components/ui/Field';

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    employees,
    exportBackupSnapshot,
    showToast,
  } = usePreviewStore();

  const [companyName, setCompanyName] = useState(settings.appDisplayName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress);
  const [companyPhone, setCompanyPhone] = useState(settings.companyPhone);
  const [ownerDisplayName, setOwnerDisplayName] = useState(
    settings.ownerDisplayName,
  );
  const [ownerEmail, setOwnerEmail] = useState(settings.ownerEmail);
  const [empPrefix, setEmpPrefix] = useState(settings.employeeIdPrefix);
  const [empPadding, setEmpPadding] = useState(String(settings.employeeIdPadding));
  const [defaultCheckIn, setDefaultCheckIn] = useState(settings.defaultCheckIn);
  const [defaultCheckOut, setDefaultCheckOut] = useState(
    settings.defaultCheckOut,
  );
  const [defaultPaymentMethod, setDefaultPaymentMethod] =
    useState<PaymentMethod>(settings.defaultPaymentMethod);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Password change preview
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMessage, setPwMessage] = useState<{
    type: 'error' | 'info';
    text: string;
  } | null>(null);
  const [backupFileNote, setBackupFileNote] = useState<string | null>(null);

  const nextIdPreview = generateNextEmployeeCode(
    employees,
    empPrefix || 'EMP',
    Number(empPadding) || 4,
  );

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !['image/jpeg', 'image/png'].includes(file.type) &&
      !/\.(jpe?g|png)$/i.test(file.name)
    ) {
      setLogoError('Upload a JPG, JPEG, or PNG image file.');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo image must be under 2 MB.');
      e.target.value = '';
      return;
    }
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const safePadding = Math.min(8, Math.max(2, Number(empPadding) || 4));
    updateSettings({
      appDisplayName: companyName.trim() || appConfig.appName,
      tagline: tagline.trim() || appConfig.tagline,
      logoUrl: logoUrl || appConfig.logoPath,
      companyAddress: companyAddress.trim() || appConfig.companyAddress,
      companyPhone: companyPhone.trim() || appConfig.companyPhone,
      ownerDisplayName: ownerDisplayName.trim() || appConfig.ownerDisplayName,
      ownerEmail: ownerEmail.trim() || appConfig.ownerEmailPlaceholder,
      employeeIdPrefix: (empPrefix.trim() || 'EMP').toUpperCase(),
      employeeIdPadding: safePadding,
      defaultCheckIn,
      defaultCheckOut,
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
      text: 'Frontend preview: password hashing and storage will run on Node.js + Express + SQLite.',
    });
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
  };

  const handleExportBackup = () => {
    const json = exportBackupSnapshot();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(
      `wellbeing-backup-preview-${dateStamp}.json`,
      json,
      'application/json',
    );
    showToast('Exported preview backup JSON snapshot');
  };

  const handleValidateBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.employees)) {
          setBackupFileNote('Invalid snapshot format: missing employees list.');
          return;
        }
        setBackupFileNote(
          `Valid snapshot (${parsed.employees.length} employees, ${parsed.clients?.length ?? 0} clients). Full restore will connect to SQLite later.`,
        );
      } catch {
        setBackupFileNote('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Company branding, contact details, ID format, currency, and admin
          settings.
        </p>
      </div>

      <PreviewModeNotice />

      <form onSubmit={handleSaveSettings} className="space-y-5">
        {/* Company Profile & Logo */}
        <section className="space-y-5 rounded-[16px] border border-border bg-white p-5 lg:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Company profile &amp; logo
              </h2>
              <p className="text-xs text-ink-secondary">
                Displayed across the sidebar, login page, and A4 payslips.
              </p>
            </div>
          </div>

          {/* Official Logo Upload / Reset */}
          <div className="flex flex-col gap-4 rounded-[14px] border border-border bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <AppLogo src={logoUrl} alt={companyName} size="xl" />
              <div>
                <p className="text-sm font-bold text-ink">Company logo</p>
                <p className="text-xs text-ink-muted">
                  Official logo stored at{' '}
                  <code className="rounded bg-lavender px-1 py-0.5 font-mono text-[11px] text-brand">
                    {appConfig.logoPath}
                  </code>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleLogoUpload}
                className="sr-only"
              />
              <Button
                variant="lavender"
                size="sm"
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload logo</span>
              </Button>
              {logoUrl !== appConfig.logoPath && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLogoUrl(appConfig.logoPath);
                    setLogoError(null);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset official logo</span>
                </Button>
              )}
            </div>
          </div>

          {logoError && (
            <p className="text-xs font-medium text-danger-text">{logoError}</p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company name" htmlFor="set-company">
              <Input
                id="set-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </Field>
            <Field label="Tagline" htmlFor="set-tagline">
              <Input
                id="set-tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
            </Field>
            <Field label="Company phone number" htmlFor="set-phone">
              <Input
                id="set-phone"
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
              />
            </Field>
            <Field label="Currency" htmlFor="set-currency">
              <Input
                id="set-currency"
                value={`${settings.currencyCode} ${settings.currencySymbol} (Indian Rupee)`}
                disabled
              />
            </Field>
          </div>

          <Field label="Company address" htmlFor="set-address">
            <Textarea
              id="set-address"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
            />
          </Field>
        </section>

        {/* Admin Settings & Employee ID Configuration */}
        <section className="space-y-5 rounded-[16px] border border-border bg-white p-5 lg:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <Hash className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Admin &amp; Employee ID configuration
              </h2>
              <p className="text-xs text-ink-secondary">
                Next auto-generated Employee ID preview:{' '}
                <strong className="text-brand tabular-nums">
                  {nextIdPreview}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Admin display name" htmlFor="set-owner">
              <Input
                id="set-owner"
                value={ownerDisplayName}
                onChange={(e) => setOwnerDisplayName(e.target.value)}
              />
            </Field>
            <Field label="Admin email" htmlFor="set-email">
              <Input
                id="set-email"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
            </Field>
            <Field label="Employee ID prefix" htmlFor="set-prefix">
              <Input
                id="set-prefix"
                value={empPrefix}
                onChange={(e) => setEmpPrefix(e.target.value.toUpperCase())}
                placeholder="EMP"
              />
            </Field>
            <Field label="ID zero-padding digits" htmlFor="set-padding">
              <Input
                id="set-padding"
                type="number"
                min={2}
                max={8}
                value={empPadding}
                onChange={(e) => setEmpPadding(e.target.value)}
              />
            </Field>
            <Field label="Default check-in" htmlFor="set-in">
              <Input
                id="set-in"
                type="time"
                value={defaultCheckIn}
                onChange={(e) => setDefaultCheckIn(e.target.value)}
              />
            </Field>
            <Field label="Default check-out" htmlFor="set-out">
              <Input
                id="set-out"
                type="time"
                value={defaultCheckOut}
                onChange={(e) => setDefaultCheckOut(e.target.value)}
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
            <Button type="submit" size="lg">
              Save settings (preview)
            </Button>
          </div>
        </section>
      </form>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-[16px] border border-border bg-white p-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Admin password</h2>
              <p className="text-xs text-ink-secondary">
                Single administrator account security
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

        {/* Backup Snapshot */}
        <section className="space-y-4 rounded-[16px] border border-border bg-white p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-lavender text-brand">
              <DatabaseBackup className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Local backup snapshot</h2>
              <p className="text-xs text-ink-secondary">
                Preview JSON export &amp; file validation
              </p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary">
            Real SQLite database backup and restore will be enabled once the
            Node.js + Express backend is developed.
          </p>

          <div className="space-y-2.5">
            <Button onClick={handleExportBackup} fullWidth>
              <Download className="h-4 w-4" />
              <span>Export JSON snapshot</span>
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

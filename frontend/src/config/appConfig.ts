/**
 * Central application configuration.
 * Change `appName` (or any placeholder below) here to rebrand the entire frontend.
 * No application or organization names are hardcoded inside UI components.
 */
export const appConfig = {
  /** Temporary configurable application name */
  appName: 'Employee Management System',
  /** Short subtitle displayed under the app name in headers and sidebar */
  workspaceSubtitle: 'Owner Workspace',
  /** Access badge shown on login and sidebar */
  accessLabel: 'OWNER ONLY',
  /** Generic owner display name (do not replace with invented personal names) */
  ownerDisplayName: 'Owner',
  /** Generic email placeholder for login and settings */
  ownerEmailPlaceholder: 'owner@company.example',
  /** Auto-generated employee ID prefix & zero-padding length (EMP-0001 format) */
  employeeIdPrefix: 'EMP',
  employeeIdPadding: 4,
  /** Currency settings */
  currencyCode: 'INR',
  currencySymbol: '₹',
  currencyLocale: 'en-IN',
  /** Default backend API base URL (used once Node.js + Express + SQLite is connected) */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api',
  /**
   * Current runtime mode:
   * - 'preview': UI-only in-memory preview (no real database writes)
   * - 'api': Connects to the Node.js + Express + SQLite backend
   */
  dataMode: 'preview' as 'preview' | 'api',
  /** App version label */
  version: '0.1.0-preview',
} as const;

export type AppConfig = typeof appConfig;

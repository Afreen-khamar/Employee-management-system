import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { PreviewStoreProvider } from './context/PreviewStoreContext';
import { AdvancesPage } from './pages/AdvancesPage';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeeDetailPage } from './pages/EmployeeDetailPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { LoginPage } from './pages/LoginPage';
import { MorePage } from './pages/MorePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PayrollHistoryPage } from './pages/PayrollHistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { SalaryPage } from './pages/SalaryPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <PreviewStoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/"
            element={
              <AppShell>
                <DashboardPage />
              </AppShell>
            }
          />
          <Route
            path="/notifications"
            element={
              <AppShell showBack backTo="/">
                <NotificationsPage />
              </AppShell>
            }
          />
          <Route
            path="/employees"
            element={
              <AppShell>
                <EmployeesPage />
              </AppShell>
            }
          />
          <Route
            path="/employees/:id"
            element={
              <AppShell showBack backTo="/employees">
                <EmployeeDetailPage />
              </AppShell>
            }
          />
          <Route
            path="/attendance"
            element={
              <AppShell>
                <AttendancePage />
              </AppShell>
            }
          />
          <Route
            path="/salary"
            element={
              <AppShell>
                <SalaryPage />
              </AppShell>
            }
          />
          <Route
            path="/advances"
            element={
              <AppShell showBack backTo="/more">
                <AdvancesPage />
              </AppShell>
            }
          />
          <Route
            path="/payroll"
            element={
              <AppShell showBack backTo="/more">
                <PayrollHistoryPage />
              </AppShell>
            }
          />
          <Route
            path="/reports"
            element={
              <AppShell showBack backTo="/more">
                <ReportsPage />
              </AppShell>
            }
          />
          <Route
            path="/settings"
            element={
              <AppShell showBack backTo="/more">
                <SettingsPage />
              </AppShell>
            }
          />
          <Route
            path="/more"
            element={
              <AppShell>
                <MorePage />
              </AppShell>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PreviewStoreProvider>
  );
}

export default App;

import React from 'react';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './components/auth/LoginPage';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { dataService } from './services/dataService';
import { AuditLogPage } from './pages/AuditLogPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { ObjectsPage } from './pages/ObjectsPage';
import { SettlementsPage } from './pages/SettlementsPage';
import { TasksPage } from './pages/TasksPage';
import { UsersRolesPage } from './pages/UsersRolesPage';
import { WorkTypesPage } from './pages/WorkTypesPage';

const ActiveView: React.FC = () => {
  const { activeSection, isLoading, loadError, reload } = useAppData();

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Загрузка данных">
        <div className="h-8 w-64 bg-[#E4E8E4] rounded" />
        <div className="h-28 bg-white border border-[#DCE1DC] rounded-md" />
        <div className="h-72 bg-white border border-[#DCE1DC] rounded-md" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-white border border-[#FECACA] rounded-md p-6 max-w-lg">
        <h2 className="text-base font-semibold text-[#7F1D1D]">Ошибка загрузки данных</h2>
        <p className="mt-1.5 text-sm text-[#48544F]">{loadError}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors"
        >
          Повторить попытку
        </button>
      </div>
    );
  }

  switch (activeSection) {
    case 'dashboard': return <DashboardPage />;
    case 'settlements': return <SettlementsPage />;
    case 'objects': return <ObjectsPage />;
    case 'work-types': return <WorkTypesPage />;
    case 'tasks': return <TasksPage />;
    case 'employees': return <EmployeesPage />;
    case 'audit-log': return <AuditLogPage />;
    case 'users': return <UsersRolesPage />;
    default: return <DashboardPage />;
  }
};

const DataApplication: React.FC = () => (
  <AppDataProvider>
    <AppShell>
      <ActiveView />
    </AppShell>
  </AppDataProvider>
);

const AuthenticatedApplication: React.FC = () => {
  const { session, profile, isLoading, profileError, signOut } = useAuth();

  if (dataService.mode !== 'supabase') {
    return <DataApplication />;
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F5F6F4] flex items-center justify-center">
        <div className="text-sm text-[#64716B]">Проверка учётной записи…</div>
      </main>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  if (!profile || !profile.is_active) {
    return (
      <main className="min-h-screen bg-[#F5F6F4] flex items-center justify-center px-4 py-10">
        <section className="w-full max-w-lg bg-white border border-[#DCE1DC] rounded-lg p-7">
          <h1 className="text-xl font-semibold text-[#1B2420]">Доступ пока не активирован</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64716B]">
            Учётная запись зарегистрирована, но профиль ещё не активирован администратором.
            Обратитесь к администратору системы.
          </p>
          {profileError && (
            <p className="mt-3 text-xs text-[#991B1B]">{profileError}</p>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded"
          >
            Выйти
          </button>
        </section>
      </main>
    );
  }

  return <DataApplication />;
};

export default function App() {
  return (
    <AuthProvider>
      <AuthenticatedApplication />
    </AuthProvider>
  );
}

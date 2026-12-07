import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  History,
  LayoutDashboard,
  MapPin,
  Menu,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { NavigationSection } from '../../types/entities';
import { USER_ROLE_LABELS } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { ToastContainer } from '../ui/ToastContainer';

interface NavItemDef {
  id: NavigationSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'directories' | 'admin';
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Главная панель', icon: LayoutDashboard, group: 'main' },
  { id: 'tasks', label: 'Работы и задачи', icon: ClipboardList, group: 'main' },
  { id: 'objects', label: 'Объекты благоустройства', icon: Building2, group: 'directories' },
  { id: 'inspections', label: 'Осмотры объектов', icon: ClipboardCheck, group: 'directories' },
  { id: 'settlements', label: 'Населённые пункты', icon: MapPin, group: 'directories' },
  { id: 'work-types', label: 'Виды работ', icon: Wrench, group: 'directories' },
  { id: 'employees', label: 'Сотрудники', icon: Users, group: 'directories' },
  { id: 'audit-log', label: 'История изменений', icon: History, group: 'admin' },
  { id: 'users', label: 'Пользователи и роли', icon: ShieldCheck, group: 'admin' },
];

export const SECTION_TITLES: Record<NavigationSection, string> = {
  dashboard: 'Главная панель',
  tasks: 'Работы и задачи',
  objects: 'Объекты благоустройства',
  inspections: 'Осмотры объектов',
  settlements: 'Населённые пункты',
  'work-types': 'Виды работ',
  employees: 'Сотрудники',
  'audit-log': 'История изменений',
  users: 'Пользователи и роли',
};

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    activeSection,
    navigate,
    stats,
    storageMode,
    snapshot,
    currentUser,
    permissions,
    switchDemoUser,
    isRoleModalOpen,
    setRoleModalOpen,
    toasts,
    dismissToast,
  } = useAppData();
  const { signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openTasksCount = stats.newTasks + stats.activeProcessTasks;

  const handleNavClick = (id: NavigationSection) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  const renderNavGroup = (group: NavItemDef['group']) => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const counter =
            item.id === 'tasks'
              ? openTasksCount
              : item.id === 'objects'
                ? stats.totalObjects
                : item.id === 'settlements'
                  ? stats.totalSettlements
                  : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 text-[13.5px] rounded transition-colors text-left ${
                isActive
                  ? 'bg-[#283E34] text-white font-medium'
                  : 'text-[#CBD5CE] hover:bg-[#21322A] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#86C4A3]' : 'text-[#8FA196]'}`} />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {counter !== null && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive ? 'text-[#C6E2D2]' : 'text-[#8FA196]'
                  }`}
                >
                  {counter}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#18251F] text-[#E6ECE8]">
      {/* Brand mark */}
      <div className="px-4 py-5 border-b border-[#263830] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded bg-[#1B5E3F] border border-[#2F7D57] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 20h16" strokeLinecap="round" />
              <path d="M6 20V9l6-5 6 5v11" strokeLinejoin="round" />
              <path d="M12 20v-7" strokeLinecap="round" />
              <path d="M9.5 13.5L12 11l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white leading-tight truncate">
              Мульминское СП
            </div>
            <div className="text-xs text-[#9BB0A3] leading-tight truncate mt-0.5">
              Учёт благоустройства
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Закрыть меню навигации"
          className="lg:hidden p-1.5 text-[#CBD5CE] hover:text-white rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Основная навигация" className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {renderNavGroup('main')}
        <div className="border-t border-[#263830] pt-4">
          <div className="px-3 mb-2 text-xs text-[#889B90]">Реестры и справочники</div>
          {renderNavGroup('directories')}
        </div>
        <div className="border-t border-[#263830] pt-4">
          <div className="px-3 mb-2 text-xs text-[#889B90]">Контроль и доступ</div>
          {renderNavGroup('admin')}
        </div>
      </nav>

      {/* Quiet educational disclaimer */}
      <div className="px-4 py-3.5 border-t border-[#263830] text-xs text-[#8FA196] leading-relaxed">
        <div className="text-[#CBD5CE] font-medium">Учебный проект · ПМ.11</div>
        <div className="mt-0.5">
          Высокогорский р-н, РТ. Демонстрационная система, не является официальным ресурсом.
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F6F4] text-[#1B2420]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[278px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#111915]/50 animate-fade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-[272px] max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar: strict 1-row breadcrumb + account & single primary action */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#DCE1DC] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Открыть меню навигации"
              className="lg:hidden p-2 -ml-1 text-[#48544F] hover:text-[#1B2420] hover:bg-[#F0F2EF] rounded transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64716B] whitespace-nowrap">
                Мульминское СП
              </span>
              <span className="hidden sm:inline text-[#C4CCC5]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#1B2420] truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {storageMode === 'supabase' ? (
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Выйти из учётной записи"
                title={currentUser.email}
                className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 text-sm text-[#37433E] hover:bg-[#F0F2EF] border border-[#DCE1DC] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-4 h-4 text-[#1B5E3F] shrink-0" />
                <span className="hidden md:inline max-w-[160px] truncate font-medium text-[#1B2420]">
                  {currentUser.fullName.split(' ').slice(0, 2).join(' ')}
                </span>
                <span className="text-xs text-[#48544F]">{USER_ROLE_LABELS[currentUser.role]}</span>
                <span className="hidden sm:inline text-[#C4CCC5]" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-xs text-[#64716B]">Выйти</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRoleModalOpen(true)}
                aria-label={`Выбрать демонстрационный профиль: ${currentUser.fullName} (${USER_ROLE_LABELS[currentUser.role]})`}
                className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 text-sm text-[#37433E] hover:bg-[#F0F2EF] border border-[#DCE1DC] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-4 h-4 text-[#1B5E3F] shrink-0" />
                <span className="hidden md:inline max-w-[160px] truncate font-medium text-[#1B2420]">
                  {currentUser.fullName.split(' ').slice(0, 2).join(' ')}
                </span>
                <span className="hidden md:inline text-[#C4CCC5]" aria-hidden="true">·</span>
                <span className="text-xs text-[#48544F]">{USER_ROLE_LABELS[currentUser.role]}</span>
              </button>
            )}

            {activeSection === 'dashboard' && permissions.canCreateOperational && (
              <button
                type="button"
                onClick={() => navigate('tasks', { openCreateTask: true })}
                aria-label="Новая задача"
                className="flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Новая задача</span>
              </button>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Local-only demo role switcher */}
      {storageMode !== 'supabase' && <Modal
        open={isRoleModalOpen}
        title="Демонстрационный профиль"
        subtitle="Выберите профиль, чтобы посмотреть интерфейс с соответствующей ролью. Это не вход в учётную запись."
        onClose={() => setRoleModalOpen(false)}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#48544F] bg-[#F5F6F4] border border-[#DCE1DC] rounded p-3 leading-relaxed">
            Переключение роли меняет только вид интерфейса. В публичном учебном режиме Supabase это не ограничивает доступ к базе: любой посетитель может работать с демонстрационными записями.
          </p>

          <div className="divide-y divide-[#DCE1DC] border border-[#DCE1DC] rounded">
            {snapshot.users.map((user) => {
              const isCurrent = user.id === currentUser.id;
              return (
                <div
                  key={user.id}
                  className={`flex items-center justify-between gap-4 px-4 py-3 ${
                    isCurrent ? 'bg-[#F0F5F2]' : 'bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#1B2420] truncate">
                      {user.fullName}
                    </div>
                    <div className="text-xs text-[#64716B] mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono">{user.login}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#1B5E3F] font-medium">
                        {USER_ROLE_LABELS[user.role]}
                      </span>
                      {!user.isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#991B1B]">Отключён</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isCurrent || !user.isActive}
                    onClick={() => void switchDemoUser(user.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      isCurrent
                        ? 'text-[#1B5E3F] bg-white border border-[#1B5E3F]/40 cursor-default'
                        : 'text-white bg-[#1B5E3F] hover:bg-[#144930] disabled:bg-[#C4CCC5] disabled:cursor-not-allowed'
                    }`}
                  >
                    {isCurrent ? 'Выбран' : 'Выбрать профиль'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dataService } from '../services/dataService';
import { profileToDemoUser, useAuth } from './AuthContext';
import { ActorContext } from '../services/repository';
import {
  AmenityObject,
  AmenityObjectInput,
  DashboardStats,
  DatabaseSnapshot,
  DemoUser,
  DemoUserInput,
  Employee,
  EmployeeInput,
  NavigationSection,
  RolePermissions,
  Settlement,
  SettlementInput,
  TaskStatus,
  UserRole,
  WorkTask,
  WorkTaskInput,
  WorkType,
  WorkTypeInput,
} from '../types/entities';
import { computeDashboardStats, getRolePermissions } from '../utils/analytics';
import { getTodayIsoDate } from '../utils/formatters';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export interface NavigationIntent {
  settlementFilterId?: string;
  openCreateTaskForObjectId?: string;
  openCreateTask?: boolean;
  openTaskId?: string;
  statusFilter?: TaskStatus | 'all';
}

interface AppDataContextValue {
  snapshot: DatabaseSnapshot;
  stats: DashboardStats;
  isLoading: boolean;
  loadError: string | null;
  storageMode: 'local' | 'api' | 'supabase';
  storageModeLabel: string;

  // Навигация
  activeSection: NavigationSection;
  navigate: (section: NavigationSection, intent?: NavigationIntent) => void;
  pendingIntent: NavigationIntent | null;
  consumeIntent: () => void;

  // Демо-авторизация
  currentUser: DemoUser;
  permissions: RolePermissions;
  switchDemoUser: (userId: string) => Promise<void>;
  isRoleModalOpen: boolean;
  setRoleModalOpen: (open: boolean) => void;

  // Уведомления
  toasts: ToastMessage[];
  notify: (tone: ToastMessage['tone'], text: string) => void;
  dismissToast: (id: string) => void;

  // CRUD-методы
  reload: () => Promise<void>;
  createSettlement: (input: SettlementInput) => Promise<Settlement>;
  updateSettlement: (id: string, input: SettlementInput) => Promise<Settlement>;
  deleteSettlement: (id: string) => Promise<void>;

  createObject: (input: AmenityObjectInput) => Promise<AmenityObject>;
  updateObject: (id: string, input: AmenityObjectInput) => Promise<AmenityObject>;
  deleteObject: (id: string) => Promise<void>;

  createWorkType: (input: WorkTypeInput) => Promise<WorkType>;
  updateWorkType: (id: string, input: WorkTypeInput) => Promise<WorkType>;
  deleteWorkType: (id: string) => Promise<void>;

  createTask: (input: WorkTaskInput) => Promise<WorkTask>;
  updateTask: (id: string, input: WorkTaskInput) => Promise<WorkTask>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<WorkTask>;
  assignTaskEmployee: (id: string, assigneeId: string | null) => Promise<WorkTask>;
  deleteTask: (id: string) => Promise<void>;

  createEmployee: (input: EmployeeInput) => Promise<Employee>;
  updateEmployee: (id: string, input: EmployeeInput) => Promise<Employee>;
  deleteEmployee: (id: string) => Promise<void>;

  createUser: (input: DemoUserInput) => Promise<DemoUser>;
  updateUser: (id: string, input: DemoUserInput) => Promise<DemoUser>;
  deleteUser: (id: string) => Promise<void>;

  resetDemoData: () => Promise<void>;
  clearAllData: () => Promise<void>;
}

const EMPTY_SNAPSHOT: DatabaseSnapshot = {
  version: 1,
  settlements: [],
  objects: [],
  workTypes: [],
  tasks: [],
  employees: [],
  auditLogs: [],
  users: [],
};

const FALLBACK_USER: DemoUser = {
  id: 'usr-admin',
  fullName: 'Каримов Тимур Наилевич',
  login: 'admin.demo',
  role: UserRole.Admin,
  position: 'Администратор системы (демо)',
  email: 'admin.demo@example.local',
  isActive: true,
  lastDemoLoginAt: new Date().toISOString(),
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const [snapshot, setSnapshot] = useState<DatabaseSnapshot>(EMPTY_SNAPSHOT);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavigationSection>('dashboard');
  const [pendingIntent, setPendingIntent] = useState<NavigationIntent | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('usr-admin');
  const [isRoleModalOpen, setRoleModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (tone: ToastMessage['tone'], text: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const next = await dataService.getSnapshot();
      setSnapshot(next);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить данные.';
      setLoadError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const currentUser = useMemo<DemoUser>(() => {
    if (dataService.mode === 'supabase' && auth.profile) {
      return profileToDemoUser(auth.profile);
    }
    const found = snapshot.users.find((u) => u.id === currentUserId && u.isActive);
    if (found) return found;
    const firstActive = snapshot.users.find((u) => u.isActive);
    return firstActive ?? snapshot.users[0] ?? FALLBACK_USER;
  }, [auth.profile, snapshot.users, currentUserId]);

  const permissions = useMemo(
    () => getRolePermissions(currentUser.role),
    [currentUser.role]
  );

  const actor = useMemo<ActorContext>(
    () => ({ name: currentUser.fullName, role: currentUser.role }),
    [currentUser.fullName, currentUser.role]
  );

  const todayIso = getTodayIsoDate();

  const stats = useMemo(
    () =>
      computeDashboardStats(
        snapshot.settlements,
        snapshot.objects,
        snapshot.tasks,
        snapshot.employees,
        todayIso
      ),
    [snapshot.settlements, snapshot.objects, snapshot.tasks, snapshot.employees, todayIso]
  );

  const navigate = useCallback((section: NavigationSection, intent?: NavigationIntent) => {
    setActiveSection(section);
    setPendingIntent(intent ?? null);
  }, []);

  const consumeIntent = useCallback(() => {
    setPendingIntent(null);
  }, []);

  const runMutation = useCallback(
    async <T,>(fn: () => Promise<T>, successMessage?: string): Promise<T> => {
      try {
        const result = await fn();
        const next = await dataService.getSnapshot();
        setSnapshot(next);
        if (successMessage) {
          notify('success', successMessage);
        }
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Ошибка выполнения операции.';
        notify('error', msg);
        throw err;
      }
    },
    [notify]
  );

  const switchDemoUser = useCallback(
    async (userId: string) => {
      if (dataService.mode === 'supabase') {
        notify('info', 'В облачном режиме вход выполняется через Supabase Auth.');
        return;
      }
      const target = snapshot.users.find((u) => u.id === userId);
      if (!target) return;
      if (!target.isActive) {
        notify('error', 'Эта демонстрационная учётная запись отключена.');
        return;
      }
      setCurrentUserId(target.id);
      await dataService.touchUserDemoLogin(target.id);
      const next = await dataService.getSnapshot();
      setSnapshot(next);
      setRoleModalOpen(false);
      notify('info', `Активный демо-профиль: ${target.fullName}`);
    },
    [snapshot.users, notify]
  );

  const createSettlement = useCallback(
    (input: SettlementInput) =>
      runMutation(
        () => dataService.createSettlement(input, actor),
        `Населённый пункт «${input.name.trim()}» добавлен.`
      ),
    [actor, runMutation]
  );

  const updateSettlement = useCallback(
    (id: string, input: SettlementInput) =>
      runMutation(
        () => dataService.updateSettlement(id, input, actor),
        `Запись «${input.name.trim()}» обновлена.`
      ),
    [actor, runMutation]
  );

  const deleteSettlement = useCallback(
    (id: string) =>
      runMutation(
        () => dataService.deleteSettlement(id, actor),
        'Населённый пункт удалён из реестра.'
      ),
    [actor, runMutation]
  );

  const createObject = useCallback(
    (input: AmenityObjectInput) =>
      runMutation(
        () => dataService.createObject(input, actor),
        `Объект «${input.name.trim()}» зарегистрирован.`
      ),
    [actor, runMutation]
  );

  const updateObject = useCallback(
    (id: string, input: AmenityObjectInput) =>
      runMutation(
        () => dataService.updateObject(id, input, actor),
        `Карточка объекта «${input.name.trim()}» сохранена.`
      ),
    [actor, runMutation]
  );

  const deleteObject = useCallback(
    (id: string) =>
      runMutation(() => dataService.deleteObject(id, actor), 'Объект благоустройства удалён.'),
    [actor, runMutation]
  );

  const createWorkType = useCallback(
    (input: WorkTypeInput) =>
      runMutation(
        () => dataService.createWorkType(input, actor),
        `Вид работ «${input.name.trim()}» добавлен.`
      ),
    [actor, runMutation]
  );

  const updateWorkType = useCallback(
    (id: string, input: WorkTypeInput) =>
      runMutation(
        () => dataService.updateWorkType(id, input, actor),
        `Вид работ «${input.name.trim()}» обновлён.`
      ),
    [actor, runMutation]
  );

  const deleteWorkType = useCallback(
    (id: string) =>
      runMutation(() => dataService.deleteWorkType(id, actor), 'Вид работ удалён.'),
    [actor, runMutation]
  );

  const createTask = useCallback(
    (input: WorkTaskInput) =>
      runMutation(() => dataService.createTask(input, actor), 'Новая задача зарегистрирована.'),
    [actor, runMutation]
  );

  const updateTask = useCallback(
    (id: string, input: WorkTaskInput) =>
      runMutation(() => dataService.updateTask(id, input, actor), 'Изменения задачи сохранены.'),
    [actor, runMutation]
  );

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) =>
      runMutation(
        () => dataService.updateTaskStatus(id, status, actor),
        'Статус задачи обновлён.'
      ),
    [actor, runMutation]
  );

  const assignTaskEmployee = useCallback(
    (id: string, assigneeId: string | null) =>
      runMutation(
        () => dataService.assignTaskEmployee(id, assigneeId, actor),
        'Ответственный сотрудник обновлён.'
      ),
    [actor, runMutation]
  );

  const deleteTask = useCallback(
    (id: string) =>
      runMutation(() => dataService.deleteTask(id, actor), 'Задача удалена из журнала.'),
    [actor, runMutation]
  );

  const createEmployee = useCallback(
    (input: EmployeeInput) =>
      runMutation(
        () => dataService.createEmployee(input, actor),
        `Сотрудник «${input.fullName.trim()}» добавлен.`
      ),
    [actor, runMutation]
  );

  const updateEmployee = useCallback(
    (id: string, input: EmployeeInput) =>
      runMutation(
        () => dataService.updateEmployee(id, input, actor),
        `Карточка сотрудника «${input.fullName.trim()}» обновлена.`
      ),
    [actor, runMutation]
  );

  const deleteEmployee = useCallback(
    (id: string) =>
      runMutation(() => dataService.deleteEmployee(id, actor), 'Сотрудник удалён из справочника.'),
    [actor, runMutation]
  );

  const createUser = useCallback(
    (input: DemoUserInput) =>
      runMutation(
        () => dataService.createUser(input, actor),
        `Демо-пользователь «${input.login.trim()}» создан.`
      ),
    [actor, runMutation]
  );

  const updateUser = useCallback(
    (id: string, input: DemoUserInput) =>
      runMutation(
        async () => {
          const updated = await dataService.updateUser(id, input, actor);
          if (dataService.mode === 'supabase' && auth.profile?.id === id) {
            await auth.refreshProfile();
          }
          return updated;
        },
        `Профиль «${input.fullName.trim()}» обновлён.`
      ),
    [actor, auth.profile?.id, auth.refreshProfile, runMutation]
  );

  const deleteUser = useCallback(
    (id: string) =>
      runMutation(async () => {
        await dataService.deleteUser(id, actor);
        if (id === currentUserId) {
          setCurrentUserId('usr-admin');
        }
      }, 'Демо-пользователь удалён.'),
    [actor, currentUserId, runMutation]
  );

  const resetDemoData = useCallback(async () => {
    try {
      const next = await dataService.resetDemoData(actor);
      setSnapshot(next);
      notify('success', 'Демонстрационные данные повторно заполнены.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Ошибка сброса данных.');
    }
  }, [actor, notify]);

  const clearAllData = useCallback(async () => {
    try {
      const next = await dataService.clearAllData(actor);
      setSnapshot(next);
      notify('info', 'Все демонстрационные реестры очищены.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Ошибка очистки данных.');
    }
  }, [actor, notify]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      snapshot,
      stats,
      isLoading,
      loadError,
      storageMode: dataService.mode,
      storageModeLabel: dataService.modeLabel,
      activeSection,
      navigate,
      pendingIntent,
      consumeIntent,
      currentUser,
      permissions,
      switchDemoUser,
      isRoleModalOpen,
      setRoleModalOpen,
      toasts,
      notify,
      dismissToast,
      reload,
      createSettlement,
      updateSettlement,
      deleteSettlement,
      createObject,
      updateObject,
      deleteObject,
      createWorkType,
      updateWorkType,
      deleteWorkType,
      createTask,
      updateTask,
      updateTaskStatus,
      assignTaskEmployee,
      deleteTask,
      createEmployee,
      updateEmployee,
      deleteEmployee,
      createUser,
      updateUser,
      deleteUser,
      resetDemoData,
      clearAllData,
    }),
    [
      snapshot,
      stats,
      isLoading,
      loadError,
      activeSection,
      navigate,
      pendingIntent,
      consumeIntent,
      currentUser,
      permissions,
      switchDemoUser,
      isRoleModalOpen,
      toasts,
      notify,
      dismissToast,
      reload,
      createSettlement,
      updateSettlement,
      deleteSettlement,
      createObject,
      updateObject,
      deleteObject,
      createWorkType,
      updateWorkType,
      deleteWorkType,
      createTask,
      updateTask,
      updateTaskStatus,
      assignTaskEmployee,
      deleteTask,
      createEmployee,
      updateEmployee,
      deleteEmployee,
      createUser,
      updateUser,
      deleteUser,
      resetDemoData,
      clearAllData,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}

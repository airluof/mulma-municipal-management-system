import {
  AmenityObject,
  AmenityObjectInput,
  DatabaseSnapshot,
  DemoUser,
  DemoUserInput,
  Employee,
  EmployeeInput,
  Settlement,
  SettlementInput,
  TaskStatus,
  UserRole,
  WorkTask,
  WorkTaskInput,
  WorkType,
  WorkTypeInput,
} from '../types/entities';

export interface ActorContext {
  name: string;
  role: UserRole;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Единый интерфейс репозитория данных.
 * На этапе 1 реализуется через LocalStorageRepository (демонстрационное хранилище).
 * На этапе 2 без изменения UI-компонентов заменяется на ApiRepository (Express + Supabase PostgreSQL).
 */
export interface IDataRepository {
  readonly mode: 'local' | 'api' | 'supabase';
  readonly modeLabel: string;

  getSnapshot(): Promise<DatabaseSnapshot>;

  // Населённые пункты
  createSettlement(input: SettlementInput, actor: ActorContext): Promise<Settlement>;
  updateSettlement(id: string, input: SettlementInput, actor: ActorContext): Promise<Settlement>;
  deleteSettlement(id: string, actor: ActorContext): Promise<void>;

  // Объекты благоустройства
  createObject(input: AmenityObjectInput, actor: ActorContext): Promise<AmenityObject>;
  updateObject(id: string, input: AmenityObjectInput, actor: ActorContext): Promise<AmenityObject>;
  deleteObject(id: string, actor: ActorContext): Promise<void>;

  // Виды работ
  createWorkType(input: WorkTypeInput, actor: ActorContext): Promise<WorkType>;
  updateWorkType(id: string, input: WorkTypeInput, actor: ActorContext): Promise<WorkType>;
  deleteWorkType(id: string, actor: ActorContext): Promise<void>;

  // Работы и задачи
  createTask(input: WorkTaskInput, actor: ActorContext): Promise<WorkTask>;
  updateTask(id: string, input: WorkTaskInput, actor: ActorContext): Promise<WorkTask>;
  updateTaskStatus(id: string, status: TaskStatus, actor: ActorContext): Promise<WorkTask>;
  assignTaskEmployee(id: string, assigneeId: string | null, actor: ActorContext): Promise<WorkTask>;
  deleteTask(id: string, actor: ActorContext): Promise<void>;

  // Сотрудники
  createEmployee(input: EmployeeInput, actor: ActorContext): Promise<Employee>;
  updateEmployee(id: string, input: EmployeeInput, actor: ActorContext): Promise<Employee>;
  deleteEmployee(id: string, actor: ActorContext): Promise<void>;

  // Демонстрационные пользователи
  createUser(input: DemoUserInput, actor: ActorContext): Promise<DemoUser>;
  updateUser(id: string, input: DemoUserInput, actor: ActorContext): Promise<DemoUser>;
  deleteUser(id: string, actor: ActorContext): Promise<void>;
  touchUserDemoLogin(id: string): Promise<DemoUser | null>;

  // Управление демонстрационными данными
  resetDemoData(actor: ActorContext): Promise<DatabaseSnapshot>;
  clearAllData(actor: ActorContext): Promise<DatabaseSnapshot>;
}

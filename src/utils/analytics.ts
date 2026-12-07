import {
  AmenityObject,
  AmenityObjectInput,
  CategoryBreakdownRow,
  DashboardStats,
  DemoUserInput,
  Employee,
  EmployeeInput,
  ObjectCategory,
  ObjectCondition,
  RolePermissions,
  Settlement,
  SettlementInput,
  SettlementStatsRow,
  TaskFilterState,
  TaskPriority,
  TaskStatus,
  UserRole,
  ValidationErrors,
  WorkTask,
  WorkTaskInput,
  WorkTypeInput,
} from '../types/entities';
import { OBJECT_CATEGORY_LIST } from './formatters';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  [TaskPriority.Low]: 1,
  [TaskPriority.Medium]: 2,
  [TaskPriority.High]: 3,
  [TaskPriority.Critical]: 4,
};

const STATUS_RANK: Record<TaskStatus, number> = {
  [TaskStatus.New]: 1,
  [TaskStatus.InProgress]: 2,
  [TaskStatus.InReview]: 3,
  [TaskStatus.Completed]: 4,
  [TaskStatus.Cancelled]: 5,
};

export function isTaskOverdue(task: WorkTask, referenceDateIso: string): boolean {
  if (task.status === TaskStatus.Completed || task.status === TaskStatus.Cancelled) {
    return false;
  }
  if (!task.dueDate) return false;
  return task.dueDate < referenceDateIso;
}

export function isObjectNeedingAttention(obj: AmenityObject): boolean {
  return (
    obj.condition === ObjectCondition.NeedsRepair ||
    obj.condition === ObjectCondition.Critical
  );
}

export function computeDashboardStats(
  settlements: Settlement[],
  objects: AmenityObject[],
  tasks: WorkTask[],
  employees: Employee[],
  referenceDateIso: string
): DashboardStats {
  const totalObjects = objects.length;
  const objectsNeedingAttention = objects.filter(isObjectNeedingAttention).length;

  let newTasks = 0;
  let inProgressTasks = 0;
  let inReviewTasks = 0;
  let completedTasks = 0;
  let cancelledTasks = 0;
  let overdueTasks = 0;

  for (const task of tasks) {
    if (task.status === TaskStatus.New) newTasks += 1;
    else if (task.status === TaskStatus.InProgress) inProgressTasks += 1;
    else if (task.status === TaskStatus.InReview) inReviewTasks += 1;
    else if (task.status === TaskStatus.Completed) completedTasks += 1;
    else if (task.status === TaskStatus.Cancelled) cancelledTasks += 1;

    if (isTaskOverdue(task, referenceDateIso)) {
      overdueTasks += 1;
    }
  }

  const totalTasks = tasks.length;
  const activeProcessTasks = inProgressTasks + inReviewTasks;
  const nonCancelled = totalTasks - cancelledTasks;
  const completionRate =
    nonCancelled > 0 ? Math.round((completedTasks / nonCancelled) * 100) : 0;

  const bySettlement: SettlementStatsRow[] = settlements.map((s) => {
    const sObjects = objects.filter((o) => o.settlementId === s.id);
    const sTasks = tasks.filter((t) => t.settlementId === s.id);
    return {
      settlementId: s.id,
      settlementName: s.name,
      settlementType: s.type,
      isAdminCenter: s.isAdminCenter,
      objectsCount: sObjects.length,
      objectsNeedingAttention: sObjects.filter(isObjectNeedingAttention).length,
      totalTasks: sTasks.length,
      newTasks: sTasks.filter((t) => t.status === TaskStatus.New).length,
      inProgressTasks: sTasks.filter((t) => t.status === TaskStatus.InProgress).length,
      inReviewTasks: sTasks.filter((t) => t.status === TaskStatus.InReview).length,
      completedTasks: sTasks.filter((t) => t.status === TaskStatus.Completed).length,
      cancelledTasks: sTasks.filter((t) => t.status === TaskStatus.Cancelled).length,
      overdueTasks: sTasks.filter((t) => isTaskOverdue(t, referenceDateIso)).length,
    };
  });

  const byCategory: CategoryBreakdownRow[] = OBJECT_CATEGORY_LIST.map(
    (category: ObjectCategory) => {
      const catObjects = objects.filter((o) => o.category === category);
      const count = catObjects.length;
      return {
        category,
        count,
        sharePercent: totalObjects > 0 ? Math.round((count / totalObjects) * 100) : 0,
        needsAttentionCount: catObjects.filter(isObjectNeedingAttention).length,
      };
    }
  );

  return {
    totalObjects,
    objectsNeedingAttention,
    totalTasks,
    newTasks,
    inProgressTasks,
    inReviewTasks,
    activeProcessTasks,
    completedTasks,
    cancelledTasks,
    overdueTasks,
    completionRate,
    activeEmployees: employees.filter((e) => e.isActive).length,
    totalSettlements: settlements.length,
    bySettlement,
    byCategory,
  };
}

export function generateNextTaskNumber(existingTasks: WorkTask[], year: number): string {
  const prefix = `ЗД-${year}-`;
  let maxSeq = 0;
  for (const task of existingTasks) {
    if (task.number.startsWith(prefix)) {
      const suffix = Number.parseInt(task.number.slice(prefix.length), 10);
      if (Number.isFinite(suffix) && suffix > maxSeq) {
        maxSeq = suffix;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function filterAndSortTasks(
  tasks: WorkTask[],
  filters: TaskFilterState,
  objectNamesById: Record<string, string>,
  settlementNamesById: Record<string, string>
): WorkTask[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (filters.status !== 'all' && task.status !== filters.status) return false;
    if (filters.settlementId && task.settlementId !== filters.settlementId) return false;
    if (filters.workTypeId && task.workTypeId !== filters.workTypeId) return false;
    if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
    if (filters.assigneeId === 'unassigned' && task.assigneeId !== null) return false;
    if (
      filters.assigneeId &&
      filters.assigneeId !== 'unassigned' &&
      task.assigneeId !== filters.assigneeId
    ) {
      return false;
    }

    if (q) {
      const objName = (objectNamesById[task.objectId] ?? '').toLowerCase();
      const settlementName = (settlementNamesById[task.settlementId] ?? '').toLowerCase();
      const hit =
        task.number.toLowerCase().includes(q) ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        objName.includes(q) ||
        settlementName.includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const dir = filters.sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    switch (filters.sortField) {
      case 'number':
        return a.number.localeCompare(b.number, 'ru') * dir;
      case 'title':
        return a.title.localeCompare(b.title, 'ru') * dir;
      case 'dueDate':
        return a.dueDate.localeCompare(b.dueDate) * dir;
      case 'createdAt':
        return a.createdAt.localeCompare(b.createdAt) * dir;
      case 'priority':
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dir;
      case 'status':
        return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * dir;
      default:
        return 0;
    }
  });
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case UserRole.Admin:
      return {
        canCreateOperational: true,
        canEditOperational: true,
        canDeleteOperational: true,
        canManageDirectories: true,
        canDeleteDirectories: true,
        canChangeTaskStatus: true,
        canAssignTasks: true,
        canManageUsers: true,
        canResetDemoData: true,
      };
    case UserRole.Staff:
      return {
        canCreateOperational: true,
        canEditOperational: true,
        canDeleteOperational: false,
        canManageDirectories: false,
        canDeleteDirectories: false,
        canChangeTaskStatus: true,
        canAssignTasks: true,
        canManageUsers: false,
        canResetDemoData: false,
      };
    case UserRole.Viewer:
    default:
      return {
        canCreateOperational: false,
        canEditOperational: false,
        canDeleteOperational: false,
        canManageDirectories: false,
        canDeleteDirectories: false,
        canChangeTaskStatus: false,
        canAssignTasks: false,
        canManageUsers: false,
        canResetDemoData: false,
      };
  }
}

export function validateSettlementInput(input: SettlementInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.name.trim()) {
    errors.name = 'Укажите название населённого пункта.';
  } else if (input.name.trim().length < 2) {
    errors.name = 'Название должно содержать не менее 2 символов.';
  }
  if (!Number.isFinite(input.populationDemo) || input.populationDemo < 0) {
    errors.populationDemo = 'Численность не может быть отрицательной.';
  }
  if (!Number.isFinite(input.areaKm2) || input.areaKm2 <= 0) {
    errors.areaKm2 = 'Укажите корректную площадь больше 0.';
  }
  if (!/^\d{6}$/.test(input.postalCode.trim())) {
    errors.postalCode = 'Почтовый индекс должен состоять из 6 цифр.';
  }
  return errors;
}

export function validateAmenityObjectInput(input: AmenityObjectInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.name.trim()) {
    errors.name = 'Укажите наименование объекта благоустройства.';
  }
  if (!input.settlementId) {
    errors.settlementId = 'Выберите населённый пункт.';
  }
  if (!input.address.trim()) {
    errors.address = 'Укажите адрес или ориентир местоположения.';
  }
  if (!input.lastInspectionDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.lastInspectionDate)) {
    errors.lastInspectionDate = 'Укажите дату последнего осмотра.';
  }
  return errors;
}

export function validateWorkTypeInput(input: WorkTypeInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.code.trim()) {
    errors.code = 'Укажите краткий код вида работ.';
  }
  if (!input.name.trim()) {
    errors.name = 'Укажите наименование вида работ.';
  }
  if (!Number.isFinite(input.standardDays) || input.standardDays < 1 || input.standardDays > 365) {
    errors.standardDays = 'Срок должен быть от 1 до 365 дней.';
  }
  return errors;
}

export function validateWorkTaskInput(input: WorkTaskInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.title.trim()) {
    errors.title = 'Укажите название работы или задачи.';
  }
  if (!input.description.trim()) {
    errors.description = 'Опишите проблему или необходимый объём работ.';
  }
  if (!input.objectId) {
    errors.objectId = 'Выберите связанный объект благоустройства.';
  }
  if (!input.settlementId) {
    errors.settlementId = 'Выберите населённый пункт.';
  }
  if (!input.workTypeId) {
    errors.workTypeId = 'Выберите вид работы.';
  }
  if (!input.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
    errors.dueDate = 'Укажите планируемый срок выполнения.';
  }
  return errors;
}

export function validateEmployeeInput(input: EmployeeInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 4) {
    errors.fullName = 'Укажите ФИО сотрудника (учебные данные).';
  }
  if (!input.position.trim()) {
    errors.position = 'Укажите должность.';
  }
  if (!input.phone.trim()) {
    errors.phone = 'Укажите демонстрационный номер телефона.';
  }
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Укажите корректный демонстрационный e-mail.';
  }
  return errors;
}

export function validateDemoUserInput(input: DemoUserInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.fullName.trim()) {
    errors.fullName = 'Укажите имя пользователя.';
  }
  if (!input.login.trim() || !/^[a-zA-Z0-9._-]{3,32}$/.test(input.login.trim())) {
    errors.login = 'Логин: 3–32 символа (латиница, цифры, точка, дефис).';
  }
  if (!input.position.trim()) {
    errors.position = 'Укажите должность или описание роли.';
  }
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Укажите корректный демонстрационный e-mail.';
  }
  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

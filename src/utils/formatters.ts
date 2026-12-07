import {
  AuditActionType,
  AuditEntityType,
  ObjectCategory,
  ObjectCondition,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../types/entities';

export const OBJECT_CATEGORY_LABELS: Record<ObjectCategory, string> = {
  [ObjectCategory.Roads]: 'Дороги',
  [ObjectCategory.Lighting]: 'Уличное освещение',
  [ObjectCategory.PublicSpaces]: 'Общественные территории',
  [ObjectCategory.Greenery]: 'Зелёные насаждения',
  [ObjectCategory.Cemeteries]: 'Места захоронения',
  [ObjectCategory.Other]: 'Другие объекты благоустройства',
};

export const OBJECT_CATEGORY_LIST: ObjectCategory[] = [
  ObjectCategory.Roads,
  ObjectCategory.Lighting,
  ObjectCategory.PublicSpaces,
  ObjectCategory.Greenery,
  ObjectCategory.Cemeteries,
  ObjectCategory.Other,
];

export const OBJECT_CONDITION_LABELS: Record<ObjectCondition, string> = {
  [ObjectCondition.Good]: 'Хорошее',
  [ObjectCondition.Satisfactory]: 'Удовлетворительное',
  [ObjectCondition.NeedsRepair]: 'Требует ремонта',
  [ObjectCondition.Critical]: 'Аварийное',
};

export const OBJECT_CONDITION_TEXT_CLASS: Record<ObjectCondition, string> = {
  [ObjectCondition.Good]: 'text-[#166534]',
  [ObjectCondition.Satisfactory]: 'text-[#3F4D47]',
  [ObjectCondition.NeedsRepair]: 'text-[#92400E]',
  [ObjectCondition.Critical]: 'text-[#991B1B] font-semibold',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.New]: 'Новая',
  [TaskStatus.InProgress]: 'В работе',
  [TaskStatus.InReview]: 'На проверке',
  [TaskStatus.Completed]: 'Выполнена',
  [TaskStatus.Cancelled]: 'Отменена',
};

export const TASK_STATUS_LIST: TaskStatus[] = [
  TaskStatus.New,
  TaskStatus.InProgress,
  TaskStatus.InReview,
  TaskStatus.Completed,
  TaskStatus.Cancelled,
];

export const TASK_STATUS_TEXT_CLASS: Record<TaskStatus, string> = {
  [TaskStatus.New]: 'text-[#1E3A5F] font-medium',
  [TaskStatus.InProgress]: 'text-[#1B5E3F] font-medium',
  [TaskStatus.InReview]: 'text-[#92400E] font-medium',
  [TaskStatus.Completed]: 'text-[#166534] font-medium',
  [TaskStatus.Cancelled]: 'text-[#64716B]',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.Low]: 'Низкий',
  [TaskPriority.Medium]: 'Средний',
  [TaskPriority.High]: 'Высокий',
  [TaskPriority.Critical]: 'Критический',
};

export const TASK_PRIORITY_LIST: TaskPriority[] = [
  TaskPriority.Low,
  TaskPriority.Medium,
  TaskPriority.High,
  TaskPriority.Critical,
];

export const TASK_PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  [TaskPriority.Low]: 'text-[#64716B]',
  [TaskPriority.Medium]: 'text-[#37433E]',
  [TaskPriority.High]: 'text-[#9A3412] font-medium',
  [TaskPriority.Critical]: 'text-[#991B1B] font-semibold',
};

export const AUDIT_ACTION_LABELS: Record<AuditActionType, string> = {
  [AuditActionType.Create]: 'Создание',
  [AuditActionType.Update]: 'Изменение',
  [AuditActionType.Delete]: 'Удаление',
  [AuditActionType.StatusChange]: 'Смена статуса',
  [AuditActionType.AssigneeChange]: 'Назначение исполнителя',
  [AuditActionType.System]: 'Система',
};

export const AUDIT_ACTION_TEXT_CLASS: Record<AuditActionType, string> = {
  [AuditActionType.Create]: 'text-[#1B5E3F] font-medium',
  [AuditActionType.Update]: 'text-[#37433E] font-medium',
  [AuditActionType.Delete]: 'text-[#991B1B] font-medium',
  [AuditActionType.StatusChange]: 'text-[#92400E] font-medium',
  [AuditActionType.AssigneeChange]: 'text-[#1E3A5F] font-medium',
  [AuditActionType.System]: 'text-[#64716B] font-medium',
};

export const AUDIT_ENTITY_LABELS: Record<AuditEntityType, string> = {
  settlement: 'Населённый пункт',
  object: 'Объект благоустройства',
  work_type: 'Вид работы',
  task: 'Работа / задача',
  employee: 'Сотрудник',
  inspection: 'Осмотр объекта',
  user: 'Пользователь',
  system: 'Хранилище данных',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.Admin]: 'Администратор',
  [UserRole.Staff]: 'Сотрудник',
  [UserRole.Viewer]: 'Наблюдатель',
};

export const USER_ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.Admin]:
    'Полный доступ ко всем справочникам, задачам, удалению записей, управлению ролями и сбросу демонстрационных данных.',
  [UserRole.Staff]:
    'Ведение реестра объектов и задач, изменение статусов выполнения и назначение ответственных сотрудников.',
  [UserRole.Viewer]:
    'Просмотр сводной статистики, реестров, карточек задач и журнала изменений без права внесения правок.',
};

export function formatDateRu(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const normalized = isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function formatDateTimeRu(isoString: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatSettlementLabel(name: string, type: string): string {
  const shortMap: Record<string, string> = {
    село: 'с.',
    деревня: 'д.',
    посёлок: 'п.',
  };
  return `${shortMap[type] ?? ''} ${name}`.trim();
}

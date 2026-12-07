import crypto from 'node:crypto';

export type SettlementType = 'село' | 'деревня' | 'посёлок';
export type ObjectCategory =
  | 'roads'
  | 'lighting'
  | 'public_spaces'
  | 'greenery'
  | 'cemeteries'
  | 'other';
export type ObjectCondition = 'good' | 'satisfactory' | 'needs_repair' | 'critical';
export type TaskStatus = 'new' | 'in_progress' | 'in_review' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type UserRole = 'admin' | 'staff' | 'viewer';
export type AuditActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'status_change'
  | 'assignee_change'
  | 'system';

export interface ServerSnapshot {
  version: number;
  settlements: Array<{
    id: string;
    name: string;
    type: SettlementType;
    isAdminCenter: boolean;
    populationDemo: number;
    areaKm2: number;
    postalCode: string;
    description: string;
    createdAt: string;
    updatedAt: string;
  }>;
  workTypes: Array<{
    id: string;
    code: string;
    name: string;
    description: string;
    standardDays: number;
    createdAt: string;
    updatedAt: string;
  }>;
  objects: Array<{
    id: string;
    name: string;
    settlementId: string;
    category: ObjectCategory;
    description: string;
    address: string;
    condition: ObjectCondition;
    lastInspectionDate: string;
    createdAt: string;
    updatedAt: string;
  }>;
  employees: Array<{
    id: string;
    fullName: string;
    position: string;
    phone: string;
    email: string;
    isActive: boolean;
    notes: string;
    createdAt: string;
    updatedAt: string;
  }>;
  tasks: Array<{
    id: string;
    number: string;
    title: string;
    description: string;
    objectId: string;
    settlementId: string;
    workTypeId: string;
    assigneeId: string | null;
    priority: TaskPriority;
    createdAt: string;
    dueDate: string;
    status: TaskStatus;
    updatedAt: string;
  }>;
  users: Array<{
    id: string;
    fullName: string;
    login: string;
    role: UserRole;
    position: string;
    email: string;
    isActive: boolean;
    lastDemoLoginAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    timestamp: string;
    actionType: AuditActionType;
    entityType: string;
    entityId: string | null;
    entityTitle: string;
    description: string;
    actorName: string;
    actorRole: UserRole;
  }>;
}

export interface Actor {
  name: string;
  role: UserRole;
}

const VALID_SETTLEMENT_TYPES = new Set<string>(['село', 'деревня', 'посёлок']);
const VALID_CATEGORIES = new Set<string>([
  'roads',
  'lighting',
  'public_spaces',
  'greenery',
  'cemeteries',
  'other',
]);
const VALID_CONDITIONS = new Set<string>(['good', 'satisfactory', 'needs_repair', 'critical']);
const VALID_STATUSES = new Set<string>([
  'new',
  'in_progress',
  'in_review',
  'completed',
  'cancelled',
]);
const VALID_PRIORITIES = new Set<string>(['low', 'medium', 'high', 'critical']);
const VALID_ROLES = new Set<string>(['admin', 'staff', 'viewer']);

const STATUS_LABELS: Record<TaskStatus, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  in_review: 'На проверке',
  completed: 'Выполнена',
  cancelled: 'Отменена',
};

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

export function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isValidSettlementType(value: unknown): value is SettlementType {
  return typeof value === 'string' && VALID_SETTLEMENT_TYPES.has(value);
}

export function isValidCategory(value: unknown): value is ObjectCategory {
  return typeof value === 'string' && VALID_CATEGORIES.has(value);
}

export function isValidCondition(value: unknown): value is ObjectCondition {
  return typeof value === 'string' && VALID_CONDITIONS.has(value);
}

export function isValidStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && VALID_STATUSES.has(value);
}

export function isValidPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && VALID_PRIORITIES.has(value);
}

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && VALID_ROLES.has(value);
}

export function createInitialServerSeed(): ServerSnapshot {
  return {
    version: 1,
    settlements: [
      {
        id: 'set-mulma',
        name: 'Мульма',
        type: 'село',
        isAdminCenter: true,
        populationDemo: 820,
        areaKm2: 4.6,
        postalCode: '422731',
        description: 'Административный центр сельского поселения.',
        createdAt: '2026-01-12T09:00:00.000Z',
        updatedAt: '2026-10-14T11:20:00.000Z',
      },
      {
        id: 'set-kzyl-bulgar',
        name: 'Кзыл-Булгар',
        type: 'посёлок',
        isAdminCenter: false,
        populationDemo: 115,
        areaKm2: 1.2,
        postalCode: '422731',
        description: 'Малый населённый пункт поселения.',
        createdAt: '2026-01-12T09:05:00.000Z',
        updatedAt: '2026-09-22T08:40:00.000Z',
      },
      {
        id: 'set-krasna',
        name: 'Красна',
        type: 'деревня',
        isAdminCenter: false,
        populationDemo: 148,
        areaKm2: 1.5,
        postalCode: '422731',
        description: 'Населённый пункт с жилой застройкой вдоль центральной улицы.',
        createdAt: '2026-01-12T09:10:00.000Z',
        updatedAt: '2026-10-03T14:15:00.000Z',
      },
      {
        id: 'set-sosmagi',
        name: 'Сосмаги',
        type: 'деревня',
        isAdminCenter: false,
        populationDemo: 230,
        areaKm2: 2.3,
        postalCode: '422731',
        description: 'Населённый пункт с детской площадкой и общественным кладбищем.',
        createdAt: '2026-01-12T09:15:00.000Z',
        updatedAt: '2026-10-18T10:05:00.000Z',
      },
      {
        id: 'set-chemertsy',
        name: 'Чемерцы',
        type: 'деревня',
        isAdminCenter: false,
        populationDemo: 174,
        areaKm2: 1.9,
        postalCode: '422731',
        description: 'Населённый пункт с подъездной автодорогой и пешеходным мостиком.',
        createdAt: '2026-01-12T09:20:00.000Z',
        updatedAt: '2026-11-01T15:30:00.000Z',
      },
    ],
    workTypes: [
      {
        id: 'wt-repair',
        code: 'РЕМ',
        name: 'Ремонт',
        description: 'Устранение повреждений покрытий, ограждений и освещения.',
        standardDays: 10,
        createdAt: '2026-01-12T09:30:00.000Z',
        updatedAt: '2026-01-12T09:30:00.000Z',
      },
      {
        id: 'wt-cleaning',
        code: 'УБР',
        name: 'Уборка',
        description: 'Санитарная очистка территорий, вывоз отходов, расчистка снега.',
        standardDays: 3,
        createdAt: '2026-01-12T09:31:00.000Z',
        updatedAt: '2026-01-12T09:31:00.000Z',
      },
      {
        id: 'wt-maintenance',
        code: 'ОБС',
        name: 'Обслуживание',
        description: 'Регламентное содержание исправных объектов.',
        standardDays: 5,
        createdAt: '2026-01-12T09:32:00.000Z',
        updatedAt: '2026-01-12T09:32:00.000Z',
      },
      {
        id: 'wt-restoration',
        code: 'ВОС',
        name: 'Восстановление',
        description: 'Восстановительные работы после неблагоприятных погодных явлений.',
        standardDays: 7,
        createdAt: '2026-01-12T09:33:00.000Z',
        updatedAt: '2026-01-12T09:33:00.000Z',
      },
      {
        id: 'wt-inspection',
        code: 'ОСМ',
        name: 'Осмотр',
        description: 'Плановое и внеплановое обследование состояния объектов.',
        standardDays: 2,
        createdAt: '2026-01-12T09:34:00.000Z',
        updatedAt: '2026-01-12T09:34:00.000Z',
      },
      {
        id: 'wt-other',
        code: 'ПРЧ',
        name: 'Прочие работы',
        description: 'Дополнительные сезонные мероприятия по благоустройству.',
        standardDays: 7,
        createdAt: '2026-01-12T09:35:00.000Z',
        updatedAt: '2026-01-12T09:35:00.000Z',
      },
    ],
    objects: [
      {
        id: 'obj-1',
        name: 'Дорога по ул. Центральная (участок 1)',
        settlementId: 'set-mulma',
        category: 'roads',
        description: 'Асфальтобетонное покрытие протяжённостью 1,4 км.',
        address: 'с. Мульма, ул. Центральная (д. 1 – д. 48)',
        condition: 'needs_repair',
        lastInspectionDate: '2026-11-18',
        createdAt: '2026-02-01T10:00:00.000Z',
        updatedAt: '2026-11-18T12:10:00.000Z',
      },
      {
        id: 'obj-7',
        name: 'Подъездная щебёночная дорога в п. Кзыл-Булгар',
        settlementId: 'set-kzyl-bulgar',
        category: 'roads',
        description: 'Участок подъездной дороги протяжённостью 0,9 км.',
        address: 'п. Кзыл-Булгар, въездная ул. Полевая',
        condition: 'critical',
        lastInspectionDate: '2026-11-22',
        createdAt: '2026-02-10T10:00:00.000Z',
        updatedAt: '2026-11-22T14:00:00.000Z',
      },
    ],
    employees: [
      {
        id: 'emp-1',
        fullName: 'Сафин Рустам Ильдусович',
        position: 'Специалист по благоустройству (учебн.)',
        phone: '+7 (900) 000-01-01',
        email: 'r.safin.demo@example.local',
        isActive: true,
        notes: 'Демонстрационная запись сотрудника.',
        createdAt: '2026-01-15T09:00:00.000Z',
        updatedAt: '2026-09-10T10:00:00.000Z',
      },
    ],
    tasks: [
      {
        id: 'task-1',
        number: 'ЗД-2026-001',
        title: 'Подсыпка и грейдирование размытого участка подъезда',
        description: 'Требуется подсыпка щебня и планировка профиля.',
        objectId: 'obj-7',
        settlementId: 'set-kzyl-bulgar',
        workTypeId: 'wt-restoration',
        assigneeId: 'emp-1',
        priority: 'critical',
        createdAt: '2026-11-23T08:30:00.000Z',
        dueDate: '2026-12-05',
        status: 'in_progress',
        updatedAt: '2026-12-04T13:15:00.000Z',
      },
    ],
    users: [
      {
        id: 'usr-admin',
        fullName: 'Каримов Тимур Наилевич',
        login: 'admin.demo',
        role: 'admin',
        position: 'Администратор системы (демо)',
        email: 'admin.demo@example.local',
        isActive: true,
        lastDemoLoginAt: '2026-12-07T08:00:00.000Z',
      },
      {
        id: 'usr-viewer',
        fullName: 'Морозова Елена Павловна',
        login: 'viewer.demo',
        role: 'viewer',
        position: 'Наблюдатель (демо)',
        email: 'viewer.demo@example.local',
        isActive: true,
        lastDemoLoginAt: '2026-12-05T14:25:00.000Z',
      },
    ],
    auditLogs: [
      {
        id: 'log-1',
        timestamp: '2026-12-04T13:15:00.000Z',
        actionType: 'system',
        entityType: 'system',
        entityId: null,
        entityTitle: 'Инициализация API',
        description: 'Запущено демонстрационное серверное хранилище (in-memory).',
        actorName: 'Система',
        actorRole: 'admin',
      },
    ],
  };
}

export class InMemoryDemoStore {
  private data: ServerSnapshot = createInitialServerSeed();

  getSnapshot(): ServerSnapshot {
    return structuredClone(this.data);
  }

  getDataRef(): ServerSnapshot {
    return this.data;
  }

  reset(actor: Actor): ServerSnapshot {
    this.data = createInitialServerSeed();
    this.addAudit('system', 'system', null, 'Сброс данных', 'Демо-данные API восстановлены.', actor);
    return this.getSnapshot();
  }

  clear(actor: Actor): ServerSnapshot {
    const users = this.data.users.length > 0 ? this.data.users : createInitialServerSeed().users;
    this.data = {
      version: 1,
      settlements: [],
      workTypes: [],
      objects: [],
      employees: [],
      tasks: [],
      users,
      auditLogs: [],
    };
    this.addAudit(
      'system',
      'system',
      null,
      'Очистка данных',
      'Демонстрационные реестры API очищены.',
      actor
    );
    return this.getSnapshot();
  }

  nextTaskNumber(): string {
    const year = new Date().getFullYear();
    const prefix = `ЗД-${year}-`;
    let maxSeq = 0;
    for (const t of this.data.tasks) {
      if (t.number.startsWith(prefix)) {
        const n = Number.parseInt(t.number.slice(prefix.length), 10);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  }

  statusLabel(status: TaskStatus): string {
    return STATUS_LABELS[status];
  }

  addAudit(
    actionType: AuditActionType,
    entityType: string,
    entityId: string | null,
    entityTitle: string,
    description: string,
    actor: Actor
  ): void {
    this.data.auditLogs.unshift({
      id: createId('log'),
      timestamp: new Date().toISOString(),
      actionType,
      entityType,
      entityId,
      entityTitle,
      description,
      actorName: actor.name,
      actorRole: actor.role,
    });
    if (this.data.auditLogs.length > 500) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 500);
    }
  }
}

export const demoStore = new InMemoryDemoStore();

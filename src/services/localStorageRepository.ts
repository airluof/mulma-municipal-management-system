import { createSeedSnapshot } from '../data/seedData';
import {
  AmenityObject,
  AmenityObjectInput,
  AuditActionType,
  AuditEntityType,
  AuditLogEntry,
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
import { generateNextTaskNumber } from '../utils/analytics';
import {
  formatSettlementLabel,
  OBJECT_CONDITION_LABELS,
  TASK_STATUS_LABELS,
  USER_ROLE_LABELS,
} from '../utils/formatters';
import { ActorContext, IDataRepository, StorageAdapter } from './repository';

export const STORAGE_KEY = 'mulma_is_demo_snapshot_v1';

function createId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function cloneSnapshot(snapshot: DatabaseSnapshot): DatabaseSnapshot {
  return JSON.parse(JSON.stringify(snapshot)) as DatabaseSnapshot;
}

function isValidSnapshot(value: unknown): value is DatabaseSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DatabaseSnapshot>;
  return (
    Array.isArray(candidate.settlements) &&
    Array.isArray(candidate.objects) &&
    Array.isArray(candidate.workTypes) &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.employees) &&
    Array.isArray(candidate.auditLogs) &&
    Array.isArray(candidate.users)
  );
}

function createMemoryFallbackStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

export class LocalStorageRepository implements IDataRepository {
  readonly mode = 'local' as const;
  readonly modeLabel = 'localStorage (демонстрационный режим)';

  private readonly storage: StorageAdapter;
  private readonly storageKey: string;

  constructor(storage?: StorageAdapter, storageKey: string = STORAGE_KEY) {
    if (storage) {
      this.storage = storage;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.storage = window.localStorage;
    } else {
      this.storage = createMemoryFallbackStorage();
    }
    this.storageKey = storageKey;
  }

  private read(): DatabaseSnapshot {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) {
        const seeded = createSeedSnapshot();
        this.write(seeded);
        return seeded;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidSnapshot(parsed)) {
        const seeded = createSeedSnapshot();
        this.write(seeded);
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = createSeedSnapshot();
      this.write(seeded);
      return seeded;
    }
  }

  private write(snapshot: DatabaseSnapshot): void {
    this.storage.setItem(this.storageKey, JSON.stringify(snapshot));
  }

  private pushAudit(
    snapshot: DatabaseSnapshot,
    params: {
      actionType: AuditActionType;
      entityType: AuditEntityType;
      entityId: string | null;
      entityTitle: string;
      description: string;
      actor: ActorContext;
    }
  ): void {
    const entry: AuditLogEntry = {
      id: createId('log'),
      timestamp: new Date().toISOString(),
      actionType: params.actionType,
      entityType: params.entityType,
      entityId: params.entityId,
      entityTitle: params.entityTitle,
      description: params.description,
      actorName: params.actor.name,
      actorRole: params.actor.role,
    };
    snapshot.auditLogs.unshift(entry);
    if (snapshot.auditLogs.length > 500) {
      snapshot.auditLogs = snapshot.auditLogs.slice(0, 500);
    }
  }

  async getSnapshot(): Promise<DatabaseSnapshot> {
    return cloneSnapshot(this.read());
  }

  // --- Населённые пункты ---

  async createSettlement(input: SettlementInput, actor: ActorContext): Promise<Settlement> {
    const db = this.read();
    const now = new Date().toISOString();
    const trimmedName = input.name.trim();
    if (db.settlements.some((s) => s.name.toLowerCase() === trimmedName.toLowerCase())) {
      throw new Error(`Населённый пункт «${trimmedName}» уже существует в реестре.`);
    }

    if (input.isAdminCenter) {
      db.settlements.forEach((s) => {
        s.isAdminCenter = false;
      });
    }

    const record: Settlement = {
      id: createId('set'),
      name: trimmedName,
      type: input.type,
      isAdminCenter: Boolean(input.isAdminCenter),
      populationDemo: Math.round(Number(input.populationDemo)),
      areaKm2: Number(Number(input.areaKm2).toFixed(2)),
      postalCode: input.postalCode.trim(),
      description: input.description.trim(),
      createdAt: now,
      updatedAt: now,
    };

    db.settlements.push(record);
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'settlement',
      entityId: record.id,
      entityTitle: formatSettlementLabel(record.name, record.type),
      description: `Добавлен населённый пункт «${record.type} ${record.name}».`,
      actor,
    });
    this.write(db);
    return record;
  }

  async updateSettlement(
    id: string,
    input: SettlementInput,
    actor: ActorContext
  ): Promise<Settlement> {
    const db = this.read();
    const idx = db.settlements.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Населённый пункт не найден.');

    const trimmedName = input.name.trim();
    if (
      db.settlements.some(
        (s) => s.id !== id && s.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      throw new Error(`Населённый пункт «${trimmedName}» уже существует в реестре.`);
    }

    if (input.isAdminCenter) {
      db.settlements.forEach((s) => {
        s.isAdminCenter = s.id === id;
      });
    }

    const prev = db.settlements[idx];
    const updated: Settlement = {
      ...prev,
      name: trimmedName,
      type: input.type,
      isAdminCenter: Boolean(input.isAdminCenter),
      populationDemo: Math.round(Number(input.populationDemo)),
      areaKm2: Number(Number(input.areaKm2).toFixed(2)),
      postalCode: input.postalCode.trim(),
      description: input.description.trim(),
      updatedAt: new Date().toISOString(),
    };
    db.settlements[idx] = updated;

    this.pushAudit(db, {
      actionType: AuditActionType.Update,
      entityType: 'settlement',
      entityId: updated.id,
      entityTitle: formatSettlementLabel(updated.name, updated.type),
      description: `Обновлены сведения о населённом пункте «${updated.name}».`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteSettlement(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.settlements.find((s) => s.id === id);
    if (!target) throw new Error('Населённый пункт не найден.');

    const linkedObjects = db.objects.filter((o) => o.settlementId === id).length;
    if (linkedObjects > 0) {
      throw new Error(
        `Невозможно удалить «${target.name}»: к нему привязаны объекты благоустройства (${linkedObjects}). Сначала перенесите или удалите связанные объекты.`
      );
    }

    const linkedTasks = db.tasks.filter((t) => t.settlementId === id).length;
    if (linkedTasks > 0) {
      throw new Error(
        `Невозможно удалить «${target.name}»: имеются связанные задачи (${linkedTasks}).`
      );
    }

    db.settlements = db.settlements.filter((s) => s.id !== id);
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'settlement',
      entityId: target.id,
      entityTitle: formatSettlementLabel(target.name, target.type),
      description: `Удалён населённый пункт «${target.type} ${target.name}».`,
      actor,
    });
    this.write(db);
  }

  // --- Объекты благоустройства ---

  async createObject(input: AmenityObjectInput, actor: ActorContext): Promise<AmenityObject> {
    const db = this.read();
    const settlement = db.settlements.find((s) => s.id === input.settlementId);
    if (!settlement) throw new Error('Выбранный населённый пункт не найден.');

    const now = new Date().toISOString();
    const record: AmenityObject = {
      id: createId('obj'),
      name: input.name.trim(),
      settlementId: input.settlementId,
      category: input.category,
      description: input.description.trim(),
      address: input.address.trim(),
      condition: input.condition,
      lastInspectionDate: input.lastInspectionDate,
      createdAt: now,
      updatedAt: now,
    };

    db.objects.unshift(record);
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'object',
      entityId: record.id,
      entityTitle: record.name,
      description: `Добавлен объект «${record.name}» (${formatSettlementLabel(settlement.name, settlement.type)}).`,
      actor,
    });
    this.write(db);
    return record;
  }

  async updateObject(
    id: string,
    input: AmenityObjectInput,
    actor: ActorContext
  ): Promise<AmenityObject> {
    const db = this.read();
    const idx = db.objects.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Объект благоустройства не найден.');

    const prev = db.objects[idx];
    const updated: AmenityObject = {
      ...prev,
      name: input.name.trim(),
      settlementId: input.settlementId,
      category: input.category,
      description: input.description.trim(),
      address: input.address.trim(),
      condition: input.condition,
      lastInspectionDate: input.lastInspectionDate,
      updatedAt: new Date().toISOString(),
    };
    db.objects[idx] = updated;

    // Синхронизируем населённый пункт у связанных задач, если объект перенесён
    if (prev.settlementId !== updated.settlementId) {
      db.tasks.forEach((t) => {
        if (t.objectId === id) {
          t.settlementId = updated.settlementId;
        }
      });
    }

    const condChange =
      prev.condition !== updated.condition
        ? ` Состояние: ${OBJECT_CONDITION_LABELS[prev.condition]} → ${OBJECT_CONDITION_LABELS[updated.condition]}.`
        : '';

    this.pushAudit(db, {
      actionType: AuditActionType.Update,
      entityType: 'object',
      entityId: updated.id,
      entityTitle: updated.name,
      description: `Изменена карточка объекта «${updated.name}».${condChange}`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteObject(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.objects.find((o) => o.id === id);
    if (!target) throw new Error('Объект благоустройства не найден.');

    const linkedTasks = db.tasks.filter((t) => t.objectId === id).length;
    if (linkedTasks > 0) {
      throw new Error(
        `Невозможно удалить объект «${target.name}»: к нему привязаны задачи (${linkedTasks}). Сначала удалите или переназначьте связанные работы.`
      );
    }

    db.objects = db.objects.filter((o) => o.id !== id);
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'object',
      entityId: target.id,
      entityTitle: target.name,
      description: `Удалён объект благоустройства «${target.name}».`,
      actor,
    });
    this.write(db);
  }

  // --- Виды работ ---

  async createWorkType(input: WorkTypeInput, actor: ActorContext): Promise<WorkType> {
    const db = this.read();
    const trimmedName = input.name.trim();
    const trimmedCode = input.code.trim().toUpperCase();
    if (db.workTypes.some((w) => w.name.toLowerCase() === trimmedName.toLowerCase())) {
      throw new Error(`Вид работ «${trimmedName}» уже существует.`);
    }

    const now = new Date().toISOString();
    const record: WorkType = {
      id: createId('wt'),
      code: trimmedCode,
      name: trimmedName,
      description: input.description.trim(),
      standardDays: Math.max(1, Math.round(Number(input.standardDays))),
      createdAt: now,
      updatedAt: now,
    };

    db.workTypes.push(record);
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'work_type',
      entityId: record.id,
      entityTitle: record.name,
      description: `Добавлен вид работ «${record.name}» (код ${record.code}).`,
      actor,
    });
    this.write(db);
    return record;
  }

  async updateWorkType(
    id: string,
    input: WorkTypeInput,
    actor: ActorContext
  ): Promise<WorkType> {
    const db = this.read();
    const idx = db.workTypes.findIndex((w) => w.id === id);
    if (idx === -1) throw new Error('Вид работ не найден.');

    const trimmedName = input.name.trim();
    if (
      db.workTypes.some((w) => w.id !== id && w.name.toLowerCase() === trimmedName.toLowerCase())
    ) {
      throw new Error(`Вид работ «${trimmedName}» уже существует.`);
    }

    const updated: WorkType = {
      ...db.workTypes[idx],
      code: input.code.trim().toUpperCase(),
      name: trimmedName,
      description: input.description.trim(),
      standardDays: Math.max(1, Math.round(Number(input.standardDays))),
      updatedAt: new Date().toISOString(),
    };
    db.workTypes[idx] = updated;

    this.pushAudit(db, {
      actionType: AuditActionType.Update,
      entityType: 'work_type',
      entityId: updated.id,
      entityTitle: updated.name,
      description: `Обновлён справочник видов работ: «${updated.name}» (регламент ${updated.standardDays} дн.).`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteWorkType(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.workTypes.find((w) => w.id === id);
    if (!target) throw new Error('Вид работ не найден.');

    const usedInTasks = db.tasks.filter((t) => t.workTypeId === id).length;
    if (usedInTasks > 0) {
      throw new Error(
        `Невозможно удалить вид работ «${target.name}»: он используется в задачах (${usedInTasks}).`
      );
    }

    db.workTypes = db.workTypes.filter((w) => w.id !== id);
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'work_type',
      entityId: target.id,
      entityTitle: target.name,
      description: `Удалён вид работ «${target.name}» (код ${target.code}).`,
      actor,
    });
    this.write(db);
  }

  // --- Работы и задачи ---

  async createTask(input: WorkTaskInput, actor: ActorContext): Promise<WorkTask> {
    const db = this.read();
    const obj = db.objects.find((o) => o.id === input.objectId);
    if (!obj) throw new Error('Связанный объект благоустройства не найден.');
    const settlement = db.settlements.find((s) => s.id === (input.settlementId || obj.settlementId));

    const now = new Date();
    const number = generateNextTaskNumber(db.tasks, now.getFullYear());
    const record: WorkTask = {
      id: createId('task'),
      number,
      title: input.title.trim(),
      description: input.description.trim(),
      objectId: input.objectId,
      settlementId: input.settlementId || obj.settlementId,
      workTypeId: input.workTypeId,
      assigneeId: input.assigneeId || null,
      priority: input.priority,
      createdAt: now.toISOString(),
      dueDate: input.dueDate,
      status: input.status,
      updatedAt: now.toISOString(),
    };

    db.tasks.unshift(record);
    const settlementLabel = settlement
      ? ` (${formatSettlementLabel(settlement.name, settlement.type)})`
      : '';
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'task',
      entityId: record.id,
      entityTitle: record.number,
      description: `Зарегистрирована новая задача «${record.title}»${settlementLabel}.`,
      actor,
    });

    if (record.assigneeId) {
      const emp = db.employees.find((e) => e.id === record.assigneeId);
      if (emp) {
        this.pushAudit(db, {
          actionType: AuditActionType.AssigneeChange,
          entityType: 'task',
          entityId: record.id,
          entityTitle: record.number,
          description: `Назначен ответственный по задаче ${record.number}: ${emp.fullName}.`,
          actor,
        });
      }
    }

    this.write(db);
    return record;
  }

  async updateTask(id: string, input: WorkTaskInput, actor: ActorContext): Promise<WorkTask> {
    const db = this.read();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Задача не найдена.');

    const prev = db.tasks[idx];
    const nextAssigneeId = input.assigneeId || null;
    const updated: WorkTask = {
      ...prev,
      title: input.title.trim(),
      description: input.description.trim(),
      objectId: input.objectId,
      settlementId: input.settlementId,
      workTypeId: input.workTypeId,
      assigneeId: nextAssigneeId,
      priority: input.priority,
      dueDate: input.dueDate,
      status: input.status,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[idx] = updated;

    const statusChanged = prev.status !== updated.status;
    const assigneeChanged = prev.assigneeId !== updated.assigneeId;
    const contentChanged =
      prev.title !== updated.title ||
      prev.description !== updated.description ||
      prev.objectId !== updated.objectId ||
      prev.workTypeId !== updated.workTypeId ||
      prev.priority !== updated.priority ||
      prev.dueDate !== updated.dueDate;

    if (contentChanged || (!statusChanged && !assigneeChanged)) {
      this.pushAudit(db, {
        actionType: AuditActionType.Update,
        entityType: 'task',
        entityId: updated.id,
        entityTitle: updated.number,
        description: `Обновлены параметры задачи ${updated.number} «${updated.title}».`,
        actor,
      });
    }

    if (statusChanged) {
      this.pushAudit(db, {
        actionType: AuditActionType.StatusChange,
        entityType: 'task',
        entityId: updated.id,
        entityTitle: updated.number,
        description: `Статус задачи «${updated.title}» изменён: ${TASK_STATUS_LABELS[prev.status]} → ${TASK_STATUS_LABELS[updated.status]}.`,
        actor,
      });
    }

    if (assigneeChanged) {
      const prevEmp = db.employees.find((e) => e.id === prev.assigneeId)?.fullName ?? 'Не назначен';
      const nextEmp =
        db.employees.find((e) => e.id === updated.assigneeId)?.fullName ?? 'Не назначен';
      this.pushAudit(db, {
        actionType: AuditActionType.AssigneeChange,
        entityType: 'task',
        entityId: updated.id,
        entityTitle: updated.number,
        description: `Изменён ответственный по задаче ${updated.number}: ${prevEmp} → ${nextEmp}.`,
        actor,
      });
    }

    this.write(db);
    return updated;
  }

  async updateTaskStatus(
    id: string,
    status: TaskStatus,
    actor: ActorContext
  ): Promise<WorkTask> {
    const db = this.read();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Задача не найдена.');

    const prev = db.tasks[idx];
    if (prev.status === status) return prev;

    const updated: WorkTask = {
      ...prev,
      status,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[idx] = updated;

    this.pushAudit(db, {
      actionType: AuditActionType.StatusChange,
      entityType: 'task',
      entityId: updated.id,
      entityTitle: updated.number,
      description: `Статус задачи «${updated.title}» изменён: ${TASK_STATUS_LABELS[prev.status]} → ${TASK_STATUS_LABELS[status]}.`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async assignTaskEmployee(
    id: string,
    assigneeId: string | null,
    actor: ActorContext
  ): Promise<WorkTask> {
    const db = this.read();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Задача не найдена.');

    const prev = db.tasks[idx];
    const normalized = assigneeId || null;
    if (prev.assigneeId === normalized) return prev;

    const updated: WorkTask = {
      ...prev,
      assigneeId: normalized,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[idx] = updated;

    const prevEmp = db.employees.find((e) => e.id === prev.assigneeId)?.fullName ?? 'Не назначен';
    const nextEmp = db.employees.find((e) => e.id === normalized)?.fullName ?? 'Не назначен';

    this.pushAudit(db, {
      actionType: AuditActionType.AssigneeChange,
      entityType: 'task',
      entityId: updated.id,
      entityTitle: updated.number,
      description: `Назначен ответственный по задаче ${updated.number}: ${prevEmp} → ${nextEmp}.`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteTask(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.tasks.find((t) => t.id === id);
    if (!target) throw new Error('Задача не найдена.');

    db.tasks = db.tasks.filter((t) => t.id !== id);
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'task',
      entityId: target.id,
      entityTitle: target.number,
      description: `Удалена задача ${target.number} «${target.title}».`,
      actor,
    });
    this.write(db);
  }

  // --- Сотрудники ---

  async createEmployee(input: EmployeeInput, actor: ActorContext): Promise<Employee> {
    const db = this.read();
    const now = new Date().toISOString();
    const record: Employee = {
      id: createId('emp'),
      fullName: input.fullName.trim(),
      position: input.position.trim(),
      phone: input.phone.trim(),
      email: input.email.trim().toLowerCase(),
      isActive: Boolean(input.isActive),
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    db.employees.push(record);
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'employee',
      entityId: record.id,
      entityTitle: record.fullName,
      description: `Добавлен сотрудник «${record.fullName}» (${record.position}).`,
      actor,
    });
    this.write(db);
    return record;
  }

  async updateEmployee(
    id: string,
    input: EmployeeInput,
    actor: ActorContext
  ): Promise<Employee> {
    const db = this.read();
    const idx = db.employees.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Сотрудник не найден.');

    const updated: Employee = {
      ...db.employees[idx],
      fullName: input.fullName.trim(),
      position: input.position.trim(),
      phone: input.phone.trim(),
      email: input.email.trim().toLowerCase(),
      isActive: Boolean(input.isActive),
      notes: input.notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    db.employees[idx] = updated;

    this.pushAudit(db, {
      actionType: AuditActionType.Update,
      entityType: 'employee',
      entityId: updated.id,
      entityTitle: updated.fullName,
      description: `Обновлены данные сотрудника «${updated.fullName}» (${updated.isActive ? 'активен' : 'неактивен'}).`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteEmployee(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.employees.find((e) => e.id === id);
    if (!target) throw new Error('Сотрудник не найден.');

    let unassignedCount = 0;
    db.tasks.forEach((task) => {
      if (task.assigneeId === id) {
        task.assigneeId = null;
        unassignedCount += 1;
      }
    });

    db.employees = db.employees.filter((e) => e.id !== id);
    const suffix =
      unassignedCount > 0 ? ` Снят с назначенных задач: ${unassignedCount}.` : '';
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'employee',
      entityId: target.id,
      entityTitle: target.fullName,
      description: `Удалён сотрудник «${target.fullName}».${suffix}`,
      actor,
    });
    this.write(db);
  }

  // --- Пользователи (демо) ---

  async createUser(input: DemoUserInput, actor: ActorContext): Promise<DemoUser> {
    const db = this.read();
    const normalizedLogin = input.login.trim().toLowerCase();
    if (db.users.some((u) => u.login.toLowerCase() === normalizedLogin)) {
      throw new Error(`Демо-пользователь с логином «${normalizedLogin}» уже существует.`);
    }

    const record: DemoUser = {
      id: createId('usr'),
      fullName: input.fullName.trim(),
      login: normalizedLogin,
      role: input.role,
      position: input.position.trim(),
      email: input.email.trim().toLowerCase(),
      isActive: Boolean(input.isActive),
      lastDemoLoginAt: new Date().toISOString(),
    };

    db.users.push(record);
    this.pushAudit(db, {
      actionType: AuditActionType.Create,
      entityType: 'user',
      entityId: record.id,
      entityTitle: record.login,
      description: `Создана демо-учётная запись «${record.fullName}» с ролью «${USER_ROLE_LABELS[record.role]}».`,
      actor,
    });
    this.write(db);
    return record;
  }

  async updateUser(id: string, input: DemoUserInput, actor: ActorContext): Promise<DemoUser> {
    const db = this.read();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) throw new Error('Пользователь не найден.');

    const normalizedLogin = input.login.trim().toLowerCase();
    if (db.users.some((u) => u.id !== id && u.login.toLowerCase() === normalizedLogin)) {
      throw new Error(`Демо-пользователь с логином «${normalizedLogin}» уже существует.`);
    }

    const prev = db.users[idx];
    const activeAdminsAfter = db.users.filter((u) => {
      if (u.id === id) return input.role === UserRole.Admin && input.isActive;
      return u.role === UserRole.Admin && u.isActive;
    }).length;
    if (activeAdminsAfter === 0) {
      throw new Error('В системе должен оставаться хотя бы один активный администратор.');
    }

    const updated: DemoUser = {
      ...prev,
      fullName: input.fullName.trim(),
      login: normalizedLogin,
      role: input.role,
      position: input.position.trim(),
      email: input.email.trim().toLowerCase(),
      isActive: Boolean(input.isActive),
    };
    db.users[idx] = updated;

    const roleNote =
      prev.role !== updated.role
        ? ` Роль: ${USER_ROLE_LABELS[prev.role]} → ${USER_ROLE_LABELS[updated.role]}.`
        : '';

    this.pushAudit(db, {
      actionType: AuditActionType.Update,
      entityType: 'user',
      entityId: updated.id,
      entityTitle: updated.login,
      description: `Обновлён демо-пользователь «${updated.fullName}».${roleNote}`,
      actor,
    });
    this.write(db);
    return updated;
  }

  async deleteUser(id: string, actor: ActorContext): Promise<void> {
    const db = this.read();
    const target = db.users.find((u) => u.id === id);
    if (!target) throw new Error('Пользователь не найден.');

    const remainingAdmins = db.users.filter(
      (u) => u.id !== id && u.role === UserRole.Admin && u.isActive
    ).length;
    if (remainingAdmins === 0) {
      throw new Error('Невозможно удалить единственного активного администратора.');
    }

    db.users = db.users.filter((u) => u.id !== id);
    this.pushAudit(db, {
      actionType: AuditActionType.Delete,
      entityType: 'user',
      entityId: target.id,
      entityTitle: target.login,
      description: `Удалена демо-учётная запись «${target.fullName}» (${target.login}).`,
      actor,
    });
    this.write(db);
  }

  async touchUserDemoLogin(id: string): Promise<DemoUser | null> {
    const db = this.read();
    const user = db.users.find((u) => u.id === id);
    if (!user) return null;
    user.lastDemoLoginAt = new Date().toISOString();
    this.write(db);
    return { ...user };
  }

  // --- Сброс и очистка ---

  async resetDemoData(actor: ActorContext): Promise<DatabaseSnapshot> {
    const seeded = createSeedSnapshot();
    this.pushAudit(seeded, {
      actionType: AuditActionType.System,
      entityType: 'system',
      entityId: null,
      entityTitle: 'Сброс данных',
      description: 'Демонстрационная база данных восстановлена и повторно заполнена учебными записями.',
      actor,
    });
    this.write(seeded);
    return cloneSnapshot(seeded);
  }

  async clearAllData(actor: ActorContext): Promise<DatabaseSnapshot> {
    const prev = this.read();
    const keptUsers =
      prev.users.length > 0 ? prev.users : createSeedSnapshot().users;
    const empty: DatabaseSnapshot = {
      version: 1,
      settlements: [],
      objects: [],
      workTypes: [],
      tasks: [],
      employees: [],
      users: keptUsers,
      auditLogs: [],
    };
    this.pushAudit(empty, {
      actionType: AuditActionType.System,
      entityType: 'system',
      entityId: null,
      entityTitle: 'Очистка данных',
      description:
        'Очищены все демонстрационные реестры (населённые пункты, объекты, виды работ, задачи, сотрудники). Демо-учётные записи сохранены.',
      actor,
    });
    this.write(empty);
    return cloneSnapshot(empty);
  }
}

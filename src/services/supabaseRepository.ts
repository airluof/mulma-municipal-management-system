import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database, Tables } from '../types/database.types';
import {
  AmenityObject,
  AmenityObjectInput,
  AuditLogEntry,
  DatabaseSnapshot,
  DemoUser,
  DemoUserInput,
  Employee,
  EmployeeInput,
  ObjectCategory,
  ObjectCondition,
  Settlement,
  SettlementInput,
  TaskPriority,
  TaskStatus,
  UserRole,
  WorkTask,
  WorkTaskInput,
  WorkType,
  WorkTypeInput,
} from '../types/entities';
import { ActorContext, IDataRepository } from './repository';

type SettlementRow = Tables<'settlements'>;
type ObjectRow = Tables<'amenity_objects'>;
type WorkTypeRow = Tables<'work_types'>;
type TaskRow = Tables<'work_tasks'>;
type EmployeeRow = Tables<'employees'>;
type AuditRow = Tables<'audit_logs'>;

const mapSettlement = (row: SettlementRow): Settlement => ({
  id: row.id,
  name: row.name,
  type: row.type as Settlement['type'],
  isAdminCenter: row.is_admin_center,
  populationDemo: row.population_demo,
  areaKm2: Number(row.area_km2),
  postalCode: row.postal_code,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapObject = (row: ObjectRow): AmenityObject => ({
  id: row.id,
  name: row.name,
  settlementId: row.settlement_id,
  category: row.category as ObjectCategory,
  description: row.description,
  address: row.address,
  condition: row.condition as ObjectCondition,
  lastInspectionDate: row.last_inspection_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapWorkType = (row: WorkTypeRow): WorkType => ({
  id: row.id,
  code: row.code,
  name: row.name,
  description: row.description,
  standardDays: row.standard_days,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapTask = (row: TaskRow): WorkTask => ({
  id: row.id,
  number: row.number,
  title: row.title,
  description: row.description,
  objectId: row.object_id,
  settlementId: row.settlement_id,
  workTypeId: row.work_type_id,
  assigneeId: row.assignee_id,
  priority: row.priority as TaskPriority,
  createdAt: row.created_at,
  dueDate: row.due_date,
  status: row.status as TaskStatus,
  updatedAt: row.updated_at,
});

const mapEmployee = (row: EmployeeRow): Employee => ({
  id: row.id,
  fullName: row.full_name,
  position: row.position,
  phone: row.phone,
  email: row.email,
  isActive: row.is_active,
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapAuditLog = (row: AuditRow): AuditLogEntry => ({
  id: row.id,
  timestamp: row.timestamp,
  actionType: row.action_type as AuditLogEntry['actionType'],
  entityType: row.entity_type as AuditLogEntry['entityType'],
  entityId: row.entity_id,
  entityTitle: row.entity_title,
  description: row.description,
  actorName: row.actor_name,
  actorRole: row.actor_role as UserRole,
});

function requireData<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error('База данных не вернула сохранённую запись.');
  return data;
}

export class SupabaseRepository implements IDataRepository {
  readonly mode = 'supabase' as const;
  readonly modeLabel = 'Supabase PostgreSQL (облачная база данных)';

  private get client(): SupabaseClient<Database> {
    return supabase;
  }

  async getSnapshot(): Promise<DatabaseSnapshot> {
    const [settlements, objects, workTypes, tasks, employees, auditLogs, profiles] = await Promise.all([
      this.client.from('settlements').select('*').order('name'),
      this.client.from('amenity_objects').select('*').order('created_at', { ascending: false }),
      this.client.from('work_types').select('*').order('name'),
      this.client.from('work_tasks').select('*').order('created_at', { ascending: false }),
      this.client.from('employees').select('*').order('full_name'),
      this.client.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(500),
      this.client.from('profiles').select('*').order('full_name'),
    ]);

    const rows = [
      requireData(settlements.data, settlements.error),
      requireData(objects.data, objects.error),
      requireData(workTypes.data, workTypes.error),
      requireData(tasks.data, tasks.error),
      requireData(employees.data, employees.error),
      requireData(auditLogs.data, auditLogs.error),
      requireData(profiles.data, profiles.error),
    ];

    return {
      version: 1,
      settlements: (rows[0] as SettlementRow[]).map(mapSettlement),
      objects: (rows[1] as ObjectRow[]).map(mapObject),
      workTypes: (rows[2] as WorkTypeRow[]).map(mapWorkType),
      tasks: (rows[3] as TaskRow[]).map(mapTask),
      employees: (rows[4] as EmployeeRow[]).map(mapEmployee),
      auditLogs: (rows[5] as AuditRow[]).map(mapAuditLog),
      users: (rows[6] as Tables<'profiles'>[]).map((profile) => ({
        id: profile.id,
        fullName: profile.full_name,
        login: profile.email,
        role: profile.role as UserRole,
        position: profile.position,
        email: profile.email,
        isActive: profile.is_active,
        lastDemoLoginAt: profile.created_at,
      })),
    };
  }

  private async insertOne<T>(table: string, values: Record<string, unknown>, mapper: (row: any) => T): Promise<T> {
    const { data, error } = await (this.client as any)
      .from(table)
      .insert(values)
      .select('*')
      .single();
    return mapper(requireData(data, error));
  }

  private async updateOne<T>(table: string, id: string, values: Record<string, unknown>, mapper: (row: any) => T): Promise<T> {
    const { data, error } = await (this.client as any)
      .from(table)
      .update(values)
      .eq('id', id)
      .select('*')
      .single();
    return mapper(requireData(data, error));
  }

  private async deleteOne(table: string, id: string): Promise<void> {
    const { error } = await (this.client as any).from(table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  async createSettlement(input: SettlementInput, _actor: ActorContext): Promise<Settlement> {
    return this.insertOne('settlements', {
      name: input.name.trim(),
      type: input.type,
      is_admin_center: input.isAdminCenter,
      population_demo: Math.round(Number(input.populationDemo)),
      area_km2: Number(Number(input.areaKm2).toFixed(2)),
      postal_code: input.postalCode.trim(),
      description: input.description.trim(),
    }, mapSettlement);
  }

  async updateSettlement(id: string, input: SettlementInput, _actor: ActorContext): Promise<Settlement> {
    if (input.isAdminCenter) {
      const { error } = await this.client
        .from('settlements')
        .update({ is_admin_center: false })
        .eq('is_admin_center', true)
        .neq('id', id);
      if (error) throw new Error(error.message);
    }
    return this.updateOne('settlements', id, {
      name: input.name.trim(),
      type: input.type,
      is_admin_center: input.isAdminCenter,
      population_demo: Math.round(Number(input.populationDemo)),
      area_km2: Number(Number(input.areaKm2).toFixed(2)),
      postal_code: input.postalCode.trim(),
      description: input.description.trim(),
    }, mapSettlement);
  }

  deleteSettlement(id: string, _actor: ActorContext): Promise<void> {
    return this.deleteOne('settlements', id);
  }

  async createObject(input: AmenityObjectInput, _actor: ActorContext): Promise<AmenityObject> {
    return this.insertOne('amenity_objects', {
      name: input.name.trim(),
      settlement_id: input.settlementId,
      category: input.category,
      description: input.description.trim(),
      address: input.address.trim(),
      condition: input.condition,
      last_inspection_date: input.lastInspectionDate,
    }, mapObject);
  }

  async updateObject(id: string, input: AmenityObjectInput, _actor: ActorContext): Promise<AmenityObject> {
    return this.updateOne('amenity_objects', id, {
      name: input.name.trim(),
      settlement_id: input.settlementId,
      category: input.category,
      description: input.description.trim(),
      address: input.address.trim(),
      condition: input.condition,
      last_inspection_date: input.lastInspectionDate,
    }, mapObject);
  }

  deleteObject(id: string, _actor: ActorContext): Promise<void> {
    return this.deleteOne('amenity_objects', id);
  }

  async createWorkType(input: WorkTypeInput, _actor: ActorContext): Promise<WorkType> {
    return this.insertOne('work_types', {
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description.trim(),
      standard_days: Math.max(1, Math.round(Number(input.standardDays))),
    }, mapWorkType);
  }

  async updateWorkType(id: string, input: WorkTypeInput, _actor: ActorContext): Promise<WorkType> {
    return this.updateOne('work_types', id, {
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description.trim(),
      standard_days: Math.max(1, Math.round(Number(input.standardDays))),
    }, mapWorkType);
  }

  deleteWorkType(id: string, _actor: ActorContext): Promise<void> {
    return this.deleteOne('work_types', id);
  }

  async createTask(input: WorkTaskInput, _actor: ActorContext): Promise<WorkTask> {
    return this.insertOne('work_tasks', {
      title: input.title.trim(),
      description: input.description.trim(),
      object_id: input.objectId,
      settlement_id: input.settlementId,
      work_type_id: input.workTypeId,
      assignee_id: input.assigneeId || null,
      priority: input.priority,
      due_date: input.dueDate,
      status: input.status,
    }, mapTask);
  }

  async updateTask(id: string, input: WorkTaskInput, _actor: ActorContext): Promise<WorkTask> {
    return this.updateOne('work_tasks', id, {
      title: input.title.trim(),
      description: input.description.trim(),
      object_id: input.objectId,
      settlement_id: input.settlementId,
      work_type_id: input.workTypeId,
      assignee_id: input.assigneeId || null,
      priority: input.priority,
      due_date: input.dueDate,
      status: input.status,
    }, mapTask);
  }

  async updateTaskStatus(id: string, status: TaskStatus, _actor: ActorContext): Promise<WorkTask> {
    return this.updateOne('work_tasks', id, { status }, mapTask);
  }

  async assignTaskEmployee(id: string, assigneeId: string | null, _actor: ActorContext): Promise<WorkTask> {
    return this.updateOne('work_tasks', id, { assignee_id: assigneeId }, mapTask);
  }

  deleteTask(id: string, _actor: ActorContext): Promise<void> {
    return this.deleteOne('work_tasks', id);
  }

  async createEmployee(input: EmployeeInput, _actor: ActorContext): Promise<Employee> {
    return this.insertOne('employees', {
      full_name: input.fullName.trim(),
      position: input.position.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      is_active: input.isActive,
      notes: input.notes.trim(),
    }, mapEmployee);
  }

  async updateEmployee(id: string, input: EmployeeInput, _actor: ActorContext): Promise<Employee> {
    return this.updateOne('employees', id, {
      full_name: input.fullName.trim(),
      position: input.position.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      is_active: input.isActive,
      notes: input.notes.trim(),
    }, mapEmployee);
  }

  deleteEmployee(id: string, _actor: ActorContext): Promise<void> {
    return this.deleteOne('employees', id);
  }

  async createUser(_input: DemoUserInput, _actor: ActorContext): Promise<DemoUser> {
    throw new Error('Создавайте учётные записи через Supabase Auth. Затем профиль появится в этом списке автоматически.');
  }

  async updateUser(id: string, input: DemoUserInput, _actor: ActorContext): Promise<DemoUser> {
    const { data, error } = await this.client
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        position: input.position.trim(),
        role: input.role,
        is_active: input.isActive,
      })
      .eq('id', id)
      .select('*')
      .single();

    const profile = requireData(data, error);

    return {
      id: profile.id,
      fullName: profile.full_name,
      login: profile.email,
      role: profile.role as UserRole,
      position: profile.position,
      email: profile.email,
      isActive: profile.is_active,
      lastDemoLoginAt: profile.created_at,
    };
  }

  async deleteUser(_id: string, _actor: ActorContext): Promise<void> {
    throw new Error('Удаление учётной записи выполняется через Supabase Auth, а не через таблицу профилей.');
  }

  async touchUserDemoLogin(_id: string): Promise<DemoUser | null> {
    return null;
  }

  async resetDemoData(_actor: ActorContext): Promise<DatabaseSnapshot> {
    throw new Error('Сброс демонстрационных данных доступен только в локальном режиме.');
  }

  async clearAllData(_actor: ActorContext): Promise<DatabaseSnapshot> {
    throw new Error('Полная очистка данных отключена в облачном режиме для защиты рабочих записей.');
  }
}

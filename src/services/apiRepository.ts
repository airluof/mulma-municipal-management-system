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
  WorkTask,
  WorkTaskInput,
  WorkType,
  WorkTypeInput,
} from '../types/entities';
import { ActorContext, IDataRepository } from './repository';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  actor?: ActorContext
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (actor) {
    headers['X-Demo-Actor-Name'] = encodeURIComponent(actor.name);
    headers['X-Demo-Actor-Role'] = actor.role;
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Ошибка сервера (код ${res.status}).`);
  }
  return data;
}

/**
 * REST API репозиторий для работы через Express-сервер (/api/*).
 * Активируется переменной окружения VITE_DATA_SOURCE=api.
 * Подготовлен для дальнейшего подключения PostgreSQL (Supabase) на стороне backend.
 */
export class ApiRepository implements IDataRepository {
  readonly mode = 'api' as const;
  readonly modeLabel = 'REST API (/api/*)';

  getSnapshot(): Promise<DatabaseSnapshot> {
    return requestJson<DatabaseSnapshot>('/api/snapshot');
  }

  createSettlement(input: SettlementInput, actor: ActorContext): Promise<Settlement> {
    return requestJson<Settlement>(
      '/api/settlements',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateSettlement(id: string, input: SettlementInput, actor: ActorContext): Promise<Settlement> {
    return requestJson<Settlement>(
      `/api/settlements/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  deleteSettlement(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(
      `/api/settlements/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      actor
    );
  }

  createObject(input: AmenityObjectInput, actor: ActorContext): Promise<AmenityObject> {
    return requestJson<AmenityObject>(
      '/api/objects',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateObject(
    id: string,
    input: AmenityObjectInput,
    actor: ActorContext
  ): Promise<AmenityObject> {
    return requestJson<AmenityObject>(
      `/api/objects/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  deleteObject(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(`/api/objects/${encodeURIComponent(id)}`, { method: 'DELETE' }, actor);
  }

  createWorkType(input: WorkTypeInput, actor: ActorContext): Promise<WorkType> {
    return requestJson<WorkType>(
      '/api/work-types',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateWorkType(id: string, input: WorkTypeInput, actor: ActorContext): Promise<WorkType> {
    return requestJson<WorkType>(
      `/api/work-types/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  deleteWorkType(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(
      `/api/work-types/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      actor
    );
  }

  createTask(input: WorkTaskInput, actor: ActorContext): Promise<WorkTask> {
    return requestJson<WorkTask>(
      '/api/tasks',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateTask(id: string, input: WorkTaskInput, actor: ActorContext): Promise<WorkTask> {
    return requestJson<WorkTask>(
      `/api/tasks/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  updateTaskStatus(id: string, status: TaskStatus, actor: ActorContext): Promise<WorkTask> {
    return requestJson<WorkTask>(
      `/api/tasks/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      actor
    );
  }

  assignTaskEmployee(
    id: string,
    assigneeId: string | null,
    actor: ActorContext
  ): Promise<WorkTask> {
    return requestJson<WorkTask>(
      `/api/tasks/${encodeURIComponent(id)}/assignee`,
      { method: 'PATCH', body: JSON.stringify({ assigneeId }) },
      actor
    );
  }

  deleteTask(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }, actor);
  }

  createEmployee(input: EmployeeInput, actor: ActorContext): Promise<Employee> {
    return requestJson<Employee>(
      '/api/employees',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateEmployee(id: string, input: EmployeeInput, actor: ActorContext): Promise<Employee> {
    return requestJson<Employee>(
      `/api/employees/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  deleteEmployee(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(
      `/api/employees/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      actor
    );
  }

  createUser(input: DemoUserInput, actor: ActorContext): Promise<DemoUser> {
    return requestJson<DemoUser>(
      '/api/users',
      { method: 'POST', body: JSON.stringify(input) },
      actor
    );
  }

  updateUser(id: string, input: DemoUserInput, actor: ActorContext): Promise<DemoUser> {
    return requestJson<DemoUser>(
      `/api/users/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      actor
    );
  }

  deleteUser(id: string, actor: ActorContext): Promise<void> {
    return requestJson<void>(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' }, actor);
  }

  touchUserDemoLogin(id: string): Promise<DemoUser | null> {
    return requestJson<DemoUser | null>(
      `/api/users/${encodeURIComponent(id)}/demo-login`,
      { method: 'POST' }
    );
  }

  resetDemoData(actor: ActorContext): Promise<DatabaseSnapshot> {
    return requestJson<DatabaseSnapshot>('/api/demo/reset', { method: 'POST' }, actor);
  }

  clearAllData(actor: ActorContext): Promise<DatabaseSnapshot> {
    return requestJson<DatabaseSnapshot>('/api/demo/clear', { method: 'POST' }, actor);
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalStorageRepository } from './localStorageRepository';
import { StorageAdapter } from './repository';
import {
  AuditActionType,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../types/entities';

function createMockStorage(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, val) => {
      store.set(key, val);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

const adminActor = { name: 'Каримов Тимур Наилевич', role: UserRole.Admin };

test('LocalStorageRepository seeds initial snapshot and persists CRUD changes', async () => {
  const storage = createMockStorage();
  const repo = new LocalStorageRepository(storage, 'test_key');

  const initial = await repo.getSnapshot();
  assert.equal(initial.settlements.length, 5);
  assert.equal(initial.tasks.length, 15);

  const created = await repo.createTask(
    {
      title: 'Тестовая проверка освещения',
      description: 'Осмотреть опоры № 1–5',
      objectId: 'obj-2',
      settlementId: 'set-mulma',
      workTypeId: 'wt-inspection',
      assigneeId: 'emp-3',
      priority: TaskPriority.Medium,
      dueDate: '2026-12-25',
      status: TaskStatus.New,
    },
    adminActor
  );

  assert.equal(created.number, 'ЗД-2026-016');

  // Re-instantiate repository on same storage to confirm persistence
  const repo2 = new LocalStorageRepository(storage, 'test_key');
  const afterCreate = await repo2.getSnapshot();
  assert.equal(afterCreate.tasks.length, 16);
  assert.equal(afterCreate.auditLogs[0].actionType, AuditActionType.AssigneeChange);
  assert.equal(afterCreate.auditLogs[1].actionType, AuditActionType.Create);

  await repo2.updateTaskStatus(created.id, TaskStatus.InProgress, adminActor);
  const afterStatus = await repo2.getSnapshot();
  assert.equal(afterStatus.auditLogs[0].actionType, AuditActionType.StatusChange);
  assert.match(afterStatus.auditLogs[0].description, /Новая → В работе/);

  await repo2.deleteTask(created.id, adminActor);
  const afterDelete = await repo2.getSnapshot();
  assert.equal(afterDelete.tasks.length, 15);
  assert.equal(afterDelete.auditLogs[0].actionType, AuditActionType.Delete);
});

test('LocalStorageRepository enforces referential integrity on delete and supports clear/reset', async () => {
  const repo = new LocalStorageRepository(createMockStorage(), 'test_integrity');

  // Cannot delete settlement that still has objects
  await assert.rejects(
    () => repo.deleteSettlement('set-mulma', adminActor),
    /Невозможно удалить/
  );

  // Cannot delete work type referenced by tasks
  await assert.rejects(
    () => repo.deleteWorkType('wt-repair', adminActor),
    /Невозможно удалить/
  );

  // Clear empties operational registries while keeping demo users
  const cleared = await repo.clearAllData(adminActor);
  assert.equal(cleared.settlements.length, 0);
  assert.equal(cleared.objects.length, 0);
  assert.equal(cleared.tasks.length, 0);
  assert.ok(cleared.users.length >= 1);

  // Reset restores all 5 settlements & 16 objects
  const restored = await repo.resetDemoData(adminActor);
  assert.equal(restored.settlements.length, 5);
  assert.equal(restored.objects.length, 16);
  assert.equal(restored.auditLogs[0].actionType, AuditActionType.System);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardStats,
  filterAndSortTasks,
  generateNextTaskNumber,
  getRolePermissions,
  hasValidationErrors,
  isTaskOverdue,
  validateAmenityObjectInput,
  validateSettlementInput,
  validateWorkTaskInput,
} from './analytics';
import { createSeedSnapshot } from '../data/seedData';
import {
  ObjectCategory,
  ObjectCondition,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../types/entities';

test('computeDashboardStats accurately aggregates seeded demo records', () => {
  const seed = createSeedSnapshot();
  const stats = computeDashboardStats(
    seed.settlements,
    seed.objects,
    seed.tasks,
    seed.employees,
    '2026-12-07'
  );

  assert.equal(stats.totalSettlements, 5);
  assert.equal(stats.totalObjects, 16);
  assert.equal(stats.totalTasks, 15);
  assert.equal(stats.newTasks, 4);
  assert.equal(stats.inProgressTasks, 3);
  assert.equal(stats.inReviewTasks, 2);
  assert.equal(stats.activeProcessTasks, 5);
  assert.equal(stats.completedTasks, 5);
  assert.equal(stats.cancelledTasks, 1);
  // task-1 due 2026-12-05 is in_progress -> overdue on 2026-12-07
  assert.equal(stats.overdueTasks, 1);
  // 5 completed out of 14 non-cancelled = 36%
  assert.equal(stats.completionRate, 36);
  assert.equal(stats.activeEmployees, 5);

  const mulma = stats.bySettlement.find((r) => r.settlementName === 'Мульма');
  assert.ok(mulma);
  assert.equal(mulma.objectsCount, 6);
  assert.equal(mulma.totalTasks, 6);

  const categorySum = stats.byCategory.reduce((acc, row) => acc + row.count, 0);
  assert.equal(categorySum, seed.objects.length);
});

test('isTaskOverdue ignores completed and cancelled tasks', () => {
  const seed = createSeedSnapshot();
  const completedTask = seed.tasks.find((t) => t.status === TaskStatus.Completed)!;
  const cancelledTask = seed.tasks.find((t) => t.status === TaskStatus.Cancelled)!;
  const overdueTask = seed.tasks.find((t) => t.id === 'task-1')!;

  assert.equal(isTaskOverdue(completedTask, '2026-12-31'), false);
  assert.equal(isTaskOverdue(cancelledTask, '2026-12-31'), false);
  assert.equal(isTaskOverdue(overdueTask, '2026-12-07'), true);
  assert.equal(isTaskOverdue(overdueTask, '2026-12-05'), false);
});

test('generateNextTaskNumber increments sequentially per year', () => {
  const seed = createSeedSnapshot();
  assert.equal(generateNextTaskNumber(seed.tasks, 2026), 'ЗД-2026-016');
  assert.equal(generateNextTaskNumber(seed.tasks, 2027), 'ЗД-2027-001');
  assert.equal(generateNextTaskNumber([], 2026), 'ЗД-2026-001');
});

test('filterAndSortTasks filters by status, search, assignee and sorts by priority', () => {
  const seed = createSeedSnapshot();
  const objMap = Object.fromEntries(seed.objects.map((o) => [o.id, o.name]));
  const setMap = Object.fromEntries(seed.settlements.map((s) => [s.id, s.name]));

  const unassigned = filterAndSortTasks(
    seed.tasks,
    {
      search: '',
      status: 'all',
      settlementId: '',
      workTypeId: '',
      priority: 'all',
      assigneeId: 'unassigned',
      sortField: 'number',
      sortDirection: 'asc',
    },
    objMap,
    setMap
  );
  assert.equal(unassigned.length, 1);
  assert.equal(unassigned[0].number, 'ЗД-2026-011');

  const highFirst = filterAndSortTasks(
    seed.tasks,
    {
      search: 'Кзыл-Булгар',
      status: 'all',
      settlementId: '',
      workTypeId: '',
      priority: 'all',
      assigneeId: '',
      sortField: 'priority',
      sortDirection: 'desc',
    },
    objMap,
    setMap
  );
  assert.equal(highFirst.length, 3);
  assert.equal(highFirst[0].priority, TaskPriority.Critical);
});

test('validation helpers flag missing required fields and accept valid payloads', () => {
  const badSettlement = validateSettlementInput({
    name: '',
    type: 'деревня',
    isAdminCenter: false,
    populationDemo: -5,
    areaKm2: 0,
    postalCode: '123',
    description: '',
  });
  assert.equal(hasValidationErrors(badSettlement), true);
  assert.ok(badSettlement.name);
  assert.ok(badSettlement.populationDemo);
  assert.ok(badSettlement.areaKm2);
  assert.ok(badSettlement.postalCode);

  const badObj = validateAmenityObjectInput({
    name: '',
    settlementId: '',
    category: ObjectCategory.Roads,
    description: '',
    address: '',
    condition: ObjectCondition.Good,
    lastInspectionDate: '',
  });
  assert.equal(Object.keys(badObj).length, 4);

  const validTask = validateWorkTaskInput({
    title: 'Расчистка тротуара',
    description: 'Убрать снег и наледь',
    objectId: 'obj-1',
    settlementId: 'set-mulma',
    workTypeId: 'wt-cleaning',
    assigneeId: 'emp-1',
    priority: TaskPriority.Medium,
    dueDate: '2026-12-20',
    status: TaskStatus.New,
  });
  assert.equal(hasValidationErrors(validTask), false);
});

test('getRolePermissions enforces distinct privileges per role', () => {
  const admin = getRolePermissions(UserRole.Admin);
  const staff = getRolePermissions(UserRole.Staff);
  const viewer = getRolePermissions(UserRole.Viewer);

  assert.equal(admin.canDeleteDirectories, true);
  assert.equal(admin.canManageUsers, true);
  assert.equal(staff.canCreateOperational, true);
  assert.equal(staff.canChangeTaskStatus, true);
  assert.equal(staff.canDeleteDirectories, false);
  assert.equal(staff.canManageUsers, false);
  assert.equal(viewer.canCreateOperational, false);
  assert.equal(viewer.canChangeTaskStatus, false);
});

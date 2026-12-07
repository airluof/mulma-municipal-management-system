import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Drawer } from '../components/ui/Drawer';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  TaskFilterState,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  ValidationErrors,
  WorkTask,
  WorkTaskInput,
} from '../types/entities';
import {
  filterAndSortTasks,
  hasValidationErrors,
  isTaskOverdue,
  validateWorkTaskInput,
} from '../utils/analytics';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TEXT_CLASS,
  formatDateRu,
  formatDateTimeRu,
  formatSettlementLabel,
  getTodayIsoDate,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_LIST,
  TASK_PRIORITY_TEXT_CLASS,
  TASK_STATUS_LABELS,
  TASK_STATUS_LIST,
  TASK_STATUS_TEXT_CLASS,
} from '../utils/formatters';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const TasksPage: React.FC = () => {
  const {
    snapshot,
    permissions,
    pendingIntent,
    consumeIntent,
    createTask,
    updateTask,
    updateTaskStatus,
    assignTaskEmployee,
    deleteTask,
    resetDemoData,
  } = useAppData();

  const [filters, setFilters] = useState<TaskFilterState>({
    search: '',
    status: 'all',
    settlementId: '',
    workTypeId: '',
    priority: 'all',
    assigneeId: '',
    sortField: 'status',
    sortDirection: 'asc',
  });

  const [viewingId, setViewingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WorkTask | null>(null);
  const [form, setForm] = useState<WorkTaskInput>({
    title: '',
    description: '',
    objectId: '',
    settlementId: '',
    workTypeId: '',
    assigneeId: null,
    priority: TaskPriority.Medium,
    dueDate: addDaysIso(7),
    status: TaskStatus.New,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const todayIso = getTodayIsoDate();

  const settlementsById = useMemo(
    () => Object.fromEntries(snapshot.settlements.map((s) => [s.id, s])),
    [snapshot.settlements]
  );
  const objectsById = useMemo(
    () => Object.fromEntries(snapshot.objects.map((o) => [o.id, o])),
    [snapshot.objects]
  );
  const workTypesById = useMemo(
    () => Object.fromEntries(snapshot.workTypes.map((w) => [w.id, w])),
    [snapshot.workTypes]
  );
  const employeesById = useMemo(
    () => Object.fromEntries(snapshot.employees.map((e) => [e.id, e])),
    [snapshot.employees]
  );

  const objectNamesById = useMemo(
    () => Object.fromEntries(snapshot.objects.map((o) => [o.id, o.name])),
    [snapshot.objects]
  );
  const settlementNamesById = useMemo(
    () => Object.fromEntries(snapshot.settlements.map((s) => [s.id, s.name])),
    [snapshot.settlements]
  );

  const openCreateWithObject = (presetObjectId?: string) => {
    const obj = presetObjectId
      ? snapshot.objects.find((o) => o.id === presetObjectId)
      : undefined;
    const defaultWt = snapshot.workTypes[0];
    setEditing(null);
    setForm({
      title: '',
      description: '',
      objectId: obj?.id ?? '',
      settlementId: obj?.settlementId ?? filters.settlementId ?? '',
      workTypeId: defaultWt?.id ?? '',
      assigneeId: null,
      priority: TaskPriority.Medium,
      dueDate: addDaysIso(defaultWt?.standardDays ?? 7),
      status: TaskStatus.New,
    });
    setErrors({});
    setFormOpen(true);
  };

  useEffect(() => {
    if (!pendingIntent) return;
    if (pendingIntent.settlementFilterId !== undefined) {
      setFilters((p) => ({ ...p, settlementId: pendingIntent.settlementFilterId ?? '' }));
    }
    if (pendingIntent.statusFilter !== undefined) {
      setFilters((p) => ({ ...p, status: pendingIntent.statusFilter ?? 'all' }));
    }
    if (pendingIntent.openTaskId) {
      setViewingId(pendingIntent.openTaskId);
    }
    if (pendingIntent.openCreateTaskForObjectId) {
      openCreateWithObject(pendingIntent.openCreateTaskForObjectId);
    } else if (pendingIntent.openCreateTask) {
      openCreateWithObject();
    }
    consumeIntent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingIntent, consumeIntent]);

  const statusCounts = useMemo(() => {
    const counts: Record<TaskStatus | 'all', number> = {
      all: snapshot.tasks.length,
      [TaskStatus.New]: 0,
      [TaskStatus.InProgress]: 0,
      [TaskStatus.InReview]: 0,
      [TaskStatus.Completed]: 0,
      [TaskStatus.Cancelled]: 0,
    };
    for (const t of snapshot.tasks) {
      counts[t.status] += 1;
    }
    return counts;
  }, [snapshot.tasks]);

  const visibleTasks = useMemo(
    () => filterAndSortTasks(snapshot.tasks, filters, objectNamesById, settlementNamesById),
    [snapshot.tasks, filters, objectNamesById, settlementNamesById]
  );

  const hasExtraFilters = Boolean(
    filters.search.trim() ||
      filters.status !== 'all' ||
      filters.settlementId ||
      filters.workTypeId ||
      filters.priority !== 'all' ||
      filters.assigneeId
  );

  const resetFilters = () => {
    setFilters((prev) => ({
      ...prev,
      search: '',
      status: 'all',
      settlementId: '',
      workTypeId: '',
      priority: 'all',
      assigneeId: '',
    }));
  };

  const toggleSort = (field: TaskSortField) => {
    setFilters((prev) => ({
      ...prev,
      sortField: field,
      sortDirection:
        prev.sortField === field && prev.sortDirection === 'asc' ? 'desc' : 'asc',
    }));
  };

  const renderSortIcon = (field: TaskSortField) => {
    if (filters.sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#9AA59F] inline ml-1" />;
    }
    return filters.sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#1B5E3F] inline ml-1" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#1B5E3F] inline ml-1" />
    );
  };

  const openEdit = (task: WorkTask) => {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description,
      objectId: task.objectId,
      settlementId: task.settlementId,
      workTypeId: task.workTypeId,
      assigneeId: task.assigneeId,
      priority: task.priority,
      dueDate: task.dueDate,
      status: task.status,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleObjectSelectInForm = (objectId: string) => {
    const obj = objectsById[objectId];
    setForm((prev) => ({
      ...prev,
      objectId,
      settlementId: obj ? obj.settlementId : prev.settlementId,
    }));
    setErrors((prev) => ({ ...prev, objectId: '', settlementId: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWorkTaskInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateTask(editing.id, form);
      } else {
        await createTask(form);
      }
      setFormOpen(false);
    } catch {
      // Уведомление об ошибке показывается через контекст
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      if (viewingId === deleteTarget.id) setViewingId(null);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const viewing = useMemo(
    () => snapshot.tasks.find((t) => t.id === viewingId) ?? null,
    [snapshot.tasks, viewingId]
  );

  const viewingHistory = useMemo(() => {
    if (!viewing) return [];
    return snapshot.auditLogs.filter(
      (log) => log.entityType === 'task' && log.entityId === viewing.id
    );
  }, [snapshot.auditLogs, viewing]);

  const selectableObjects = useMemo(() => {
    if (!form.settlementId) return snapshot.objects;
    const subset = snapshot.objects.filter((o) => o.settlementId === form.settlementId);
    return subset.length > 0 ? subset : snapshot.objects;
  }, [snapshot.objects, form.settlementId]);

  const canCreateTaskNow = snapshot.objects.length > 0 && snapshot.workTypes.length > 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
            Работы и задачи
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Регистрация заявок, назначение ответственных сотрудников и контроль сроков выполнения
          </p>
        </div>
        {permissions.canCreateOperational && (
          <button
            type="button"
            onClick={() => openCreateWithObject()}
            disabled={!canCreateTaskNow}
            title={
              !canCreateTaskNow
                ? 'Для создания задачи необходимы хотя бы один объект благоустройства и вид работ'
                : undefined
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Новая задача</span>
          </button>
        )}
      </div>

      {/* Status segmented control bar (interactive buttons allowed by design system) */}
      <div
        role="tablist"
        aria-label="Фильтр по статусу задачи"
        className="flex items-center gap-1 p-1 bg-[#EAECE9] border border-[#DCE1DC] rounded-md overflow-x-auto"
      >
        {(['all', ...TASK_STATUS_LIST] as const).map((statusKey) => {
          const isActive = filters.status === statusKey;
          const label = statusKey === 'all' ? 'Все' : TASK_STATUS_LABELS[statusKey];
          return (
            <button
              key={statusKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilters((p) => ({ ...p, status: statusKey }))}
              className={`px-3 py-1.5 text-sm rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                isActive
                  ? 'bg-white text-[#1B2420] font-medium border border-[#DCE1DC]'
                  : 'text-[#48544F] hover:text-[#1B2420] border border-transparent'
              }`}
            >
              <span>{label}</span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  isActive ? 'text-[#1B5E3F]' : 'text-[#64716B]'
                }`}
              >
                {statusCounts[statusKey]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & secondary filters */}
      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="relative xl:col-span-2">
            <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Номер, название, описание, объект…"
              aria-label="Поиск задач"
              className={`${inputBaseClass} pl-9`}
            />
          </div>

          <select
            value={filters.settlementId}
            onChange={(e) => setFilters((p) => ({ ...p, settlementId: e.target.value }))}
            aria-label="Фильтр по населённому пункту"
            className={inputBaseClass}
          >
            <option value="">Все нас. пункты</option>
            {snapshot.settlements.map((s) => (
              <option key={s.id} value={s.id}>
                {formatSettlementLabel(s.name, s.type)}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) =>
              setFilters((p) => ({ ...p, priority: e.target.value as TaskPriority | 'all' }))
            }
            aria-label="Фильтр по приоритету"
            className={inputBaseClass}
          >
            <option value="all">Любой приоритет</option>
            {TASK_PRIORITY_LIST.map((pr) => (
              <option key={pr} value={pr}>
                {TASK_PRIORITY_LABELS[pr]}
              </option>
            ))}
          </select>

          <select
            value={filters.assigneeId}
            onChange={(e) => setFilters((p) => ({ ...p, assigneeId: e.target.value }))}
            aria-label="Фильтр по ответственному"
            className={inputBaseClass}
          >
            <option value="">Все исполнители</option>
            <option value="unassigned">Не назначен</option>
            {snapshot.employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName.split(' ').slice(0, 2).join(' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64716B]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono tabular-nums">
              Показано: {visibleTasks.length} из {snapshot.tasks.length}
            </span>
            <select
              value={filters.workTypeId}
              onChange={(e) => setFilters((p) => ({ ...p, workTypeId: e.target.value }))}
              aria-label="Фильтр по виду работы"
              className="text-xs text-[#37433E] bg-[#F8F9F7] border border-[#DCE1DC] rounded px-2 py-1"
            >
              <option value="">Все виды работ</option>
              {snapshot.workTypes.map((wt) => (
                <option key={wt.id} value={wt.id}>
                  {wt.name}
                </option>
              ))}
            </select>
          </div>

          {hasExtraFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#1B5E3F] hover:text-[#144930] font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить фильтры</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {snapshot.tasks.length === 0 ? (
        <EmptyState
          title="Журнал работ и задач пуст"
          description={
            canCreateTaskNow
              ? 'Создайте первую задачу по содержанию или ремонту объекта благоустройства.'
              : 'Для создания задач требуются записи в справочниках объектов и видов работ. Вы можете восстановить учебный набор данных.'
          }
          actionLabel={
            permissions.canCreateOperational && canCreateTaskNow
              ? 'Новая задача'
              : permissions.canResetDemoData
                ? 'Заполнить демо-данными'
                : undefined
          }
          onAction={
            permissions.canCreateOperational && canCreateTaskNow
              ? () => openCreateWithObject()
              : permissions.canResetDemoData
                ? () => void resetDemoData()
                : undefined
          }
        />
      ) : visibleTasks.length === 0 ? (
        <EmptyState
          title="Задачи по заданным фильтрам не найдены"
          description="Попробуйте выбрать другой статус или сбросить параметры поиска."
          secondaryLabel="Сбросить фильтры"
          onSecondary={resetFilters}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left pl-4 pr-2 py-3 w-[108px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('number')}
                      className="inline-flex items-center hover:text-[#1B2420] whitespace-nowrap"
                    >
                      Номер {renderSortIcon('number')}
                    </button>
                  </th>
                  <th className="text-left px-2.5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('title')}
                      className="inline-flex items-center hover:text-[#1B2420] whitespace-nowrap"
                    >
                      Задача и объект {renderSortIcon('title')}
                    </button>
                  </th>
                  <th className="text-left px-2.5 py-3 w-[124px] whitespace-nowrap">Нас. пункт</th>
                  <th className="text-left px-2.5 py-3 w-[132px] whitespace-nowrap">Ответственный</th>
                  <th className="text-left px-2.5 py-3 w-[98px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('priority')}
                      className="inline-flex items-center hover:text-[#1B2420] whitespace-nowrap"
                    >
                      Приоритет {renderSortIcon('priority')}
                    </button>
                  </th>
                  <th className="text-left px-2.5 py-3 w-[96px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('dueDate')}
                      className="inline-flex items-center hover:text-[#1B2420] whitespace-nowrap"
                    >
                      Срок {renderSortIcon('dueDate')}
                    </button>
                  </th>
                  <th className="text-left px-2.5 py-3 w-[98px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center hover:text-[#1B2420] whitespace-nowrap"
                    >
                      Статус {renderSortIcon('status')}
                    </button>
                  </th>
                  <th className="text-right pl-2 pr-4 py-3 w-[106px] whitespace-nowrap">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {visibleTasks.map((task) => {
                  const obj = objectsById[task.objectId];
                  const settlement = settlementsById[task.settlementId];
                  const wt = workTypesById[task.workTypeId];
                  const emp = task.assigneeId ? employeesById[task.assigneeId] : null;
                  const overdue = isTaskOverdue(task, todayIso);

                  return (
                    <tr key={task.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="pl-4 pr-2 py-3 font-mono text-xs tabular-nums text-[#48544F] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewingId(task.id)}
                          className="hover:text-[#1B5E3F] hover:underline"
                        >
                          {task.number}
                        </button>
                      </td>
                      <td className="px-2.5 py-3 max-w-[290px]">
                        <button
                          type="button"
                          onClick={() => setViewingId(task.id)}
                          className="font-medium text-[#1B2420] hover:text-[#1B5E3F] hover:underline text-left block truncate max-w-full"
                        >
                          {task.title}
                        </button>
                        <div className="text-xs text-[#64716B] truncate mt-0.5">
                          {obj?.name ?? 'Объект не указан'}
                          {wt ? ` · ${wt.name}` : ''}
                        </div>
                      </td>
                      <td className="px-2.5 py-3 text-xs text-[#37433E] whitespace-nowrap">
                        {settlement
                          ? formatSettlementLabel(settlement.name, settlement.type)
                          : '—'}
                      </td>
                      <td className="px-2.5 py-3 text-xs text-[#37433E] truncate max-w-[132px]">
                        {emp ? (
                          emp.fullName.split(' ').slice(0, 2).join(' ')
                        ) : (
                          <span className="text-[#86928C]">Не назначен</span>
                        )}
                      </td>
                      <td className="px-2.5 py-3 text-xs whitespace-nowrap">
                        <span className={TASK_PRIORITY_TEXT_CLASS[task.priority]}>
                          {TASK_PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>
                      <td className="px-2.5 py-3 text-xs font-mono tabular-nums whitespace-nowrap">
                        <span className={overdue ? 'text-[#991B1B] font-semibold' : 'text-[#37433E]'}>
                          {formatDateRu(task.dueDate)}
                        </span>
                        {overdue && (
                          <div className="text-[11px] font-sans text-[#991B1B]">просрочена</div>
                        )}
                      </td>
                      <td className="px-2.5 py-3 text-xs whitespace-nowrap">
                        <span className={TASK_STATUS_TEXT_CLASS[task.status]}>
                          {TASK_STATUS_LABELS[task.status]}
                        </span>
                      </td>
                      <td className="pl-2 pr-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setViewingId(task.id)}
                            aria-label={`Просмотреть задачу ${task.number}`}
                            className="p-1.5 text-[#48544F] hover:text-[#1B2420] hover:bg-[#EDF1EE] rounded transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {permissions.canEditOperational && (
                            <button
                              type="button"
                              onClick={() => openEdit(task)}
                              aria-label={`Редактировать задачу ${task.number}`}
                              className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteOperational && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              aria-label={`Удалить задачу ${task.number}`}
                              className="p-1.5 text-[#48544F] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Task Detail Drawer with live status & assignee controls */}
      <Drawer
        open={Boolean(viewing)}
        onClose={() => setViewingId(null)}
        kicker={
          viewing
            ? `${viewing.number} · Создана ${formatDateRu(viewing.createdAt)}`
            : undefined
        }
        title={viewing?.title ?? ''}
        footer={
          viewing ? (
            <>
              <div className="flex items-center gap-2">
                {permissions.canEditOperational && (
                  <button
                    type="button"
                    onClick={() => openEdit(viewing)}
                    className="px-3.5 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] hover:bg-[#F0F2EF] rounded transition-colors"
                  >
                    Редактировать
                  </button>
                )}
                {permissions.canDeleteOperational && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(viewing)}
                    className="px-3.5 py-2 text-sm font-medium text-[#991B1B] hover:bg-[#FEF2F2] rounded transition-colors"
                  >
                    Удалить
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingId(null)}
                className="px-3.5 py-2 text-sm text-[#48544F] hover:text-[#1B2420]"
              >
                Закрыть
              </button>
            </>
          ) : undefined
        }
      >
        {viewing && (() => {
          const obj = objectsById[viewing.objectId];
          const settlement = settlementsById[viewing.settlementId];
          const wt = workTypesById[viewing.workTypeId];
          const overdue = isTaskOverdue(viewing, todayIso);

          return (
            <>
              {/* Quick operational controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#ECEFEC]">
                <FormField id="drawer-task-status" label="Текущий статус">
                  <select
                    id="drawer-task-status"
                    value={viewing.status}
                    disabled={!permissions.canChangeTaskStatus}
                    onChange={(e) =>
                      void updateTaskStatus(viewing.id, e.target.value as TaskStatus)
                    }
                    className={inputBaseClass}
                  >
                    {TASK_STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {TASK_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="drawer-task-assignee" label="Ответственный сотрудник">
                  <select
                    id="drawer-task-assignee"
                    value={viewing.assigneeId ?? ''}
                    disabled={!permissions.canAssignTasks}
                    onChange={(e) =>
                      void assignTaskEmployee(viewing.id, e.target.value || null)
                    }
                    className={inputBaseClass}
                  >
                    <option value="">Не назначен</option>
                    {snapshot.employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName}
                        {!emp.isActive ? ' (неактивен)' : ''}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <dl className="grid grid-cols-2 gap-4 text-sm border-b border-[#ECEFEC] pb-5">
                <div>
                  <dt className="text-xs text-[#64716B]">Приоритет</dt>
                  <dd className={`mt-1 ${TASK_PRIORITY_TEXT_CLASS[viewing.priority]}`}>
                    {TASK_PRIORITY_LABELS[viewing.priority]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Планируемый срок</dt>
                  <dd
                    className={`mt-1 font-mono tabular-nums ${
                      overdue ? 'text-[#991B1B] font-semibold' : 'text-[#1B2420]'
                    }`}
                  >
                    {formatDateRu(viewing.dueDate)}
                    {overdue && <span className="font-sans text-xs ml-1.5">(просрочена)</span>}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#64716B]">Объект благоустройства</dt>
                  <dd className="mt-1 font-medium text-[#1B2420]">{obj?.name ?? '—'}</dd>
                  {obj?.address && (
                    <dd className="text-xs text-[#64716B] mt-0.5">{obj.address}</dd>
                  )}
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Населённый пункт</dt>
                  <dd className="mt-1 text-[#1B2420]">
                    {settlement
                      ? formatSettlementLabel(settlement.name, settlement.type)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Вид работы</dt>
                  <dd className="mt-1 text-[#1B2420]">{wt?.name ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Создана</dt>
                  <dd className="mt-1 font-mono text-xs tabular-nums text-[#48544F]">
                    {formatDateTimeRu(viewing.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Последнее изменение</dt>
                  <dd className="mt-1 font-mono text-xs tabular-nums text-[#48544F]">
                    {formatDateTimeRu(viewing.updatedAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-medium text-[#64716B] mb-1.5">
                  Описание проблемы / объём работ
                </h3>
                <p className="text-sm text-[#1B2420] leading-relaxed whitespace-pre-line">
                  {viewing.description}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#1B2420] mb-2">
                  История изменений по задаче ({viewingHistory.length})
                </h3>
                {viewingHistory.length === 0 ? (
                  <p className="text-xs text-[#64716B]">
                    Записи в журнале появятся после изменений задачи.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#ECEFEC] border border-[#DCE1DC] rounded">
                    {viewingHistory.map((log) => (
                      <li key={log.id} className="px-3.5 py-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={AUDIT_ACTION_TEXT_CLASS[log.actionType]}>
                            {AUDIT_ACTION_LABELS[log.actionType]}
                          </span>
                          <span className="font-mono tabular-nums text-[#64716B]">
                            {formatDateTimeRu(log.timestamp)}
                          </span>
                        </div>
                        <p className="text-[#1B2420] leading-snug">{log.description}</p>
                        <div className="text-[#64716B]">{log.actorName}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          );
        })()}
      </Drawer>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editing ? `Редактирование задачи ${editing.number}` : 'Новая работа / задача'}
        subtitle={
          editing
            ? 'Изменения статуса и ответственного фиксируются в журнале.'
            : 'Уникальный номер будет присвоен автоматически.'
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] rounded hover:bg-[#F0F2EF] transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              form="task-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить изменения' : 'Создать задачу'}
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <FormField id="task-title" label="Название работы / задачи" required error={errors.title}>
            <input
              id="task-title"
              type="text"
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                setErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="Например: Замена светильника на опоре № 5"
              className={errors.title ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <FormField
            id="task-desc"
            label="Описание проблемы или необходимой работы"
            required
            error={errors.description}
          >
            <textarea
              id="task-desc"
              rows={3}
              value={form.description}
              onChange={(e) => {
                setForm((p) => ({ ...p, description: e.target.value }));
                setErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Укажите суть выявленного дефекта, объём и требуемые материалы…"
              className={errors.description ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              id="task-settlement"
              label="Населённый пункт"
              required
              error={errors.settlementId}
            >
              <select
                id="task-settlement"
                value={form.settlementId}
                onChange={(e) => {
                  const nextSetId = e.target.value;
                  const currentObj = objectsById[form.objectId];
                  setForm((p) => ({
                    ...p,
                    settlementId: nextSetId,
                    objectId:
                      currentObj && nextSetId && currentObj.settlementId !== nextSetId
                        ? ''
                        : p.objectId,
                  }));
                  setErrors((p) => ({ ...p, settlementId: '' }));
                }}
                className={errors.settlementId ? inputErrorClass : inputBaseClass}
              >
                <option value="">Выберите населённый пункт</option>
                {snapshot.settlements.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatSettlementLabel(s.name, s.type)}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="task-object"
              label="Связанный объект"
              required
              error={errors.objectId}
            >
              <select
                id="task-object"
                value={form.objectId}
                onChange={(e) => handleObjectSelectInForm(e.target.value)}
                className={errors.objectId ? inputErrorClass : inputBaseClass}
              >
                <option value="">Выберите объект</option>
                {selectableObjects.map((o) => {
                  const s = settlementsById[o.settlementId];
                  return (
                    <option key={o.id} value={o.id}>
                      {o.name}
                      {s && !form.settlementId ? ` (${s.name})` : ''}
                    </option>
                  );
                })}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="task-wt" label="Вид работы" required error={errors.workTypeId}>
              <select
                id="task-wt"
                value={form.workTypeId}
                onChange={(e) => {
                  const nextWtId = e.target.value;
                  setForm((p) => ({ ...p, workTypeId: nextWtId }));
                  setErrors((p) => ({ ...p, workTypeId: '' }));
                }}
                className={errors.workTypeId ? inputErrorClass : inputBaseClass}
              >
                <option value="">Выберите вид работы</option>
                {snapshot.workTypes.map((wt) => (
                  <option key={wt.id} value={wt.id}>
                    {wt.name} ({wt.code})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="task-assignee" label="Ответственный сотрудник">
              <select
                id="task-assignee"
                value={form.assigneeId ?? ''}
                onChange={(e) =>
                  setForm((p) => ({ ...p, assigneeId: e.target.value || null }))
                }
                className={inputBaseClass}
              >
                <option value="">Не назначен</option>
                {snapshot.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName}
                    {!emp.isActive ? ' (неактивен)' : ''}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField id="task-priority" label="Приоритет" required>
              <select
                id="task-priority"
                value={form.priority}
                onChange={(e) =>
                  setForm((p) => ({ ...p, priority: e.target.value as TaskPriority }))
                }
                className={inputBaseClass}
              >
                {TASK_PRIORITY_LIST.map((pr) => (
                  <option key={pr} value={pr}>
                    {TASK_PRIORITY_LABELS[pr]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="task-due" label="Планируемый срок" required error={errors.dueDate}>
              <input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => {
                  setForm((p) => ({ ...p, dueDate: e.target.value }));
                  setErrors((p) => ({ ...p, dueDate: '' }));
                }}
                className={errors.dueDate ? inputErrorClass : inputBaseClass}
              />
            </FormField>

            <FormField id="task-status" label="Статус" required>
              <select
                id="task-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as TaskStatus }))
                }
                className={inputBaseClass}
              >
                {TASK_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {TASK_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить задачу?"
        description={
          deleteTarget
            ? `Вы действительно хотите удалить задачу ${deleteTarget.number} «${deleteTarget.title}»? Действие будет зафиксировано в журнале изменений.`
            : ''
        }
        confirmLabel="Удалить задачу"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

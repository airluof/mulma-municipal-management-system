import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Drawer } from '../components/ui/Drawer';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { Employee, EmployeeInput, TaskStatus, ValidationErrors } from '../types/entities';
import { hasValidationErrors, validateEmployeeInput } from '../utils/analytics';
import {
  formatDateRu,
  TASK_STATUS_LABELS,
  TASK_STATUS_TEXT_CLASS,
} from '../utils/formatters';

const DEFAULT_FORM: EmployeeInput = {
  fullName: '',
  position: '',
  phone: '+7 (900) 000-00-00',
  email: 'user.demo@example.local',
  isActive: true,
  notes: '',
};

export const EmployeesPage: React.FC = () => {
  const {
    snapshot,
    permissions,
    navigate,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    resetDemoData,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.employees.filter((emp) => {
      if (activityFilter === 'active' && !emp.isActive) return false;
      if (activityFilter === 'inactive' && emp.isActive) return false;
      if (q) {
        return (
          emp.fullName.toLowerCase().includes(q) ||
          emp.position.toLowerCase().includes(q) ||
          emp.phone.toLowerCase().includes(q) ||
          emp.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [snapshot.employees, search, activityFilter]);

  const viewing = useMemo(
    () => snapshot.employees.find((e) => e.id === viewingId) ?? null,
    [snapshot.employees, viewingId]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      position: '',
      phone: '',
      email: '',
      isActive: true,
      notes: '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      fullName: emp.fullName,
      position: emp.position,
      phone: emp.phone,
      email: emp.email,
      isActive: emp.isActive,
      notes: emp.notes,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEmployeeInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateEmployee(editing.id, form);
      } else {
        await createEmployee(form);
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
      await deleteEmployee(deleteTarget.id);
      if (viewingId === deleteTarget.id) setViewingId(null);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const deleteAssignedCount = deleteTarget
    ? snapshot.tasks.filter((t) => t.assigneeId === deleteTarget.id).length
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">Сотрудники</h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Справочник ответственных исполнителей · все ФИО и контакты вымышленные (учебные)
          </p>
        </div>
        {permissions.canManageDirectories && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить сотрудника</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по ФИО, должности или контактам…"
              aria-label="Поиск сотрудников"
              className={`${inputBaseClass} pl-9`}
            />
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EAECE9] border border-[#DCE1DC] rounded self-start">
            {(
              [
                { id: 'all', label: 'Все' },
                { id: 'active', label: 'Активные' },
                { id: 'inactive', label: 'Неактивные' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActivityFilter(opt.id)}
                className={`px-3 py-1 text-xs rounded transition-colors whitespace-nowrap ${
                  activityFilter === opt.id
                    ? 'bg-white text-[#1B2420] font-medium border border-[#DCE1DC]'
                    : 'text-[#48544F] hover:text-[#1B2420] border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#64716B]">
          Показано: {filtered.length} из {snapshot.employees.length}
        </div>
      </div>

      {/* Table */}
      {snapshot.employees.length === 0 ? (
        <EmptyState
          title="Справочник сотрудников пуст"
          description="Добавьте вымышленные демонстрационные карточки сотрудников для назначения ответственных по задачам."
          actionLabel={permissions.canManageDirectories ? 'Добавить сотрудника' : undefined}
          onAction={permissions.canManageDirectories ? openCreate : undefined}
          secondaryLabel={permissions.canResetDemoData ? 'Заполнить демо-данными' : undefined}
          onSecondary={permissions.canResetDemoData ? () => void resetDemoData() : undefined}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Сотрудники не найдены"
          description="Измените фильтр активности или поисковый запрос."
          secondaryLabel="Сбросить фильтры"
          onSecondary={() => {
            setSearch('');
            setActivityFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3">ФИО (учебные данные)</th>
                  <th className="text-left px-4 py-3">Должность</th>
                  <th className="text-left px-4 py-3">Контакты (демо)</th>
                  <th className="text-left px-4 py-3 w-[115px]">Статус</th>
                  <th className="text-right px-4 py-3 w-[130px]">Активные / всего</th>
                  <th className="text-right px-5 py-3 w-[132px]">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((emp) => {
                  const assigned = snapshot.tasks.filter((t) => t.assigneeId === emp.id);
                  const activeCount = assigned.filter(
                    (t) =>
                      t.status === TaskStatus.New ||
                      t.status === TaskStatus.InProgress ||
                      t.status === TaskStatus.InReview
                  ).length;

                  return (
                    <tr key={emp.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setViewingId(emp.id)}
                          className="font-medium text-[#1B2420] hover:text-[#1B5E3F] hover:underline text-left"
                        >
                          {emp.fullName}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-[#37433E]">{emp.position}</td>
                      <td className="px-4 py-3.5 text-xs text-[#48544F]">
                        <div className="font-mono tabular-nums">{emp.phone}</div>
                        <div className="text-[#64716B] mt-0.5">{emp.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <span
                          className={
                            emp.isActive
                              ? 'text-[#166534] font-medium'
                              : 'text-[#64716B]'
                          }
                        >
                          {emp.isActive ? 'Активен' : 'Неактивен'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <span className="text-[#1B5E3F] font-medium">{activeCount}</span>
                        <span className="text-xs text-[#64716B]"> / {assigned.length}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingId(emp.id)}
                            aria-label={`Просмотреть «${emp.fullName}»`}
                            className="p-1.5 text-[#48544F] hover:text-[#1B2420] hover:bg-[#EDF1EE] rounded transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {permissions.canManageDirectories && (
                            <button
                              type="button"
                              onClick={() => openEdit(emp)}
                              aria-label={`Редактировать «${emp.fullName}»`}
                              className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteDirectories && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(emp)}
                              aria-label={`Удалить «${emp.fullName}»`}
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

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(viewing)}
        onClose={() => setViewingId(null)}
        kicker={viewing ? (viewing.isActive ? 'Активный сотрудник' : 'Неактивен') : undefined}
        title={viewing?.fullName ?? ''}
        footer={
          viewing ? (
            <>
              <div className="flex items-center gap-2">
                {permissions.canManageDirectories && (
                  <button
                    type="button"
                    onClick={() => openEdit(viewing)}
                    className="px-3.5 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] hover:bg-[#F0F2EF] rounded transition-colors"
                  >
                    Редактировать
                  </button>
                )}
                {permissions.canDeleteDirectories && (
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
          const assigned = snapshot.tasks.filter((t) => t.assigneeId === viewing.id);
          return (
            <>
              <dl className="space-y-3 text-sm border-b border-[#ECEFEC] pb-5">
                <div>
                  <dt className="text-xs text-[#64716B]">Должность</dt>
                  <dd className="mt-0.5 font-medium text-[#1B2420]">{viewing.position}</dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs text-[#64716B]">Телефон (демо)</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-[#1B2420]">
                      {viewing.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64716B]">E-mail (демо)</dt>
                    <dd className="mt-0.5 text-[#1B2420] break-all">{viewing.email}</dd>
                  </div>
                </div>
                {viewing.notes && (
                  <div>
                    <dt className="text-xs text-[#64716B]">Зона ответственности / примечание</dt>
                    <dd className="mt-0.5 text-[#37433E] leading-relaxed">{viewing.notes}</dd>
                  </div>
                )}
              </dl>

              <div>
                <h3 className="text-sm font-semibold text-[#1B2420] mb-2">
                  Назначенные задачи ({assigned.length})
                </h3>
                {assigned.length === 0 ? (
                  <p className="text-sm text-[#64716B]">Назначенных задач нет.</p>
                ) : (
                  <ul className="divide-y divide-[#ECEFEC] border border-[#DCE1DC] rounded">
                    {assigned.map((t) => (
                      <li key={t.id} className="px-3.5 py-2.5 text-sm">
                        <div className="flex items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setViewingId(null);
                              navigate('tasks', { openTaskId: t.id });
                            }}
                            className="font-mono text-xs text-[#1B5E3F] hover:underline"
                          >
                            {t.number}
                          </button>
                          <span className={`text-xs ${TASK_STATUS_TEXT_CLASS[t.status]}`}>
                            {TASK_STATUS_LABELS[t.status]}
                          </span>
                        </div>
                        <div className="text-[#1B2420] mt-0.5">{t.title}</div>
                        <div className="text-xs font-mono tabular-nums text-[#64716B] mt-0.5">
                          Срок: {formatDateRu(t.dueDate)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          );
        })()}
      </Drawer>

      {/* Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editing ? 'Редактирование сотрудника' : 'Новый сотрудник (демо)'}
        subtitle="Используйте только вымышленные демонстрационные данные."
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
              form="employee-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить' : 'Добавить'}
            </button>
          </>
        }
      >
        <form id="employee-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <FormField id="emp-name" label="ФИО" required error={errors.fullName}>
            <input
              id="emp-name"
              type="text"
              value={form.fullName}
              onChange={(e) => {
                setForm((p) => ({ ...p, fullName: e.target.value }));
                setErrors((p) => ({ ...p, fullName: '' }));
              }}
              placeholder="Иванов Алексей Петрович"
              className={errors.fullName ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <FormField id="emp-pos" label="Должность" required error={errors.position}>
            <input
              id="emp-pos"
              type="text"
              value={form.position}
              onChange={(e) => {
                setForm((p) => ({ ...p, position: e.target.value }));
                setErrors((p) => ({ ...p, position: '' }));
              }}
              placeholder="Специалист по благоустройству (учебн.)"
              className={errors.position ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="emp-phone" label="Телефон (вымышленный)" required error={errors.phone}>
              <input
                id="emp-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => {
                  setForm((p) => ({ ...p, phone: e.target.value }));
                  setErrors((p) => ({ ...p, phone: '' }));
                }}
                placeholder="+7 (900) 000-01-07"
                className={errors.phone ? inputErrorClass : inputBaseClass}
              />
            </FormField>
            <FormField id="emp-email" label="E-mail (вымышленный)" required error={errors.email}>
              <input
                id="emp-email"
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  setErrors((p) => ({ ...p, email: '' }));
                }}
                placeholder="a.ivanov.demo@example.local"
                className={errors.email ? inputErrorClass : inputBaseClass}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#1B2420] select-none cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="w-4 h-4 accent-[#1B5E3F] rounded"
            />
            <span>Сотрудник активен (доступен для назначения задач)</span>
          </label>

          <FormField id="emp-notes" label="Примечание">
            <textarea
              id="emp-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Закреплённые населённые пункты или специализация…"
              className={inputBaseClass}
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить сотрудника?"
        description={
          deleteTarget
            ? `Подтвердите удаление карточки «${deleteTarget.fullName}» из справочника.`
            : ''
        }
        warningNote={
          deleteAssignedCount > 0
            ? `За сотрудником закреплено задач: ${deleteAssignedCount}. При удалении поле «Ответственный» в этих задачах будет очищено («Не назначен»).`
            : undefined
        }
        confirmLabel="Удалить"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

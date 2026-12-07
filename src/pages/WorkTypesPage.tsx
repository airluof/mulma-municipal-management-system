import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { ValidationErrors, WorkType, WorkTypeInput } from '../types/entities';
import { hasValidationErrors, validateWorkTypeInput } from '../utils/analytics';

const DEFAULT_FORM: WorkTypeInput = {
  code: '',
  name: '',
  description: '',
  standardDays: 5,
};

export const WorkTypesPage: React.FC = () => {
  const {
    snapshot,
    permissions,
    createWorkType,
    updateWorkType,
    deleteWorkType,
    resetDemoData,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WorkType | null>(null);
  const [form, setForm] = useState<WorkTypeInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkType | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.workTypes.filter((w) => {
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
      );
    });
  }, [snapshot.workTypes, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (wt: WorkType) => {
    setEditing(wt);
    setForm({
      code: wt.code,
      name: wt.name,
      description: wt.description,
      standardDays: wt.standardDays,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWorkTypeInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateWorkType(editing.id, form);
      } else {
        await createWorkType(form);
      }
      setFormOpen(false);
    } catch {
      // Ошибка отображается через контекст
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteWorkType(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const deleteUsedCount = deleteTarget
    ? snapshot.tasks.filter((t) => t.workTypeId === deleteTarget.id).length
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">Виды работ</h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Справочник типовых работ по содержанию и ремонту объектов благоустройства
          </p>
        </div>
        {permissions.canManageDirectories && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить вид работ</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по коду, названию или описанию…"
            aria-label="Поиск видов работ"
            className={`${inputBaseClass} pl-9`}
          />
        </div>
        <div className="text-xs font-mono tabular-nums text-[#64716B]">
          Показано: {filtered.length} из {snapshot.workTypes.length}
        </div>
      </div>

      {snapshot.workTypes.length === 0 ? (
        <EmptyState
          title="Справочник видов работ пуст"
          description="Добавьте типы работ (ремонт, уборка, обслуживание и т.д.) или восстановите демонстрационный набор."
          actionLabel={permissions.canManageDirectories ? 'Добавить вид работ' : undefined}
          onAction={permissions.canManageDirectories ? openCreate : undefined}
          secondaryLabel={permissions.canResetDemoData ? 'Заполнить демо-данными' : undefined}
          onSecondary={permissions.canResetDemoData ? () => void resetDemoData() : undefined}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Виды работ не найдены"
          description="Попробуйте изменить строку поиска."
          secondaryLabel="Сбросить поиск"
          onSecondary={() => setSearch('')}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3 w-[96px]">Код</th>
                  <th className="text-left px-4 py-3 w-[200px]">Наименование</th>
                  <th className="text-left px-4 py-3">Описание</th>
                  <th className="text-right px-4 py-3 w-[140px]">Регламент, дн.</th>
                  <th className="text-right px-4 py-3 w-[110px]">В задачах</th>
                  {(permissions.canManageDirectories || permissions.canDeleteDirectories) && (
                    <th className="text-right px-5 py-3 w-[108px]">Действия</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((wt) => {
                  const usedCount = snapshot.tasks.filter((t) => t.workTypeId === wt.id).length;
                  return (
                    <tr key={wt.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#48544F]">{wt.code}</td>
                      <td className="px-4 py-3.5 font-medium text-[#1B2420]">{wt.name}</td>
                      <td className="px-4 py-3.5 text-[#48544F] leading-snug">
                        {wt.description || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                        {wt.standardDays}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                        {usedCount}
                      </td>
                      {(permissions.canManageDirectories || permissions.canDeleteDirectories) && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {permissions.canManageDirectories && (
                              <button
                                type="button"
                                onClick={() => openEdit(wt)}
                                aria-label={`Редактировать вид работ «${wt.name}»`}
                                className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {permissions.canDeleteDirectories && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(wt)}
                                aria-label={`Удалить вид работ «${wt.name}»`}
                                className="p-1.5 text-[#48544F] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editing ? 'Редактирование вида работ' : 'Новый вид работ'}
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
              form="worktype-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить' : 'Добавить'}
            </button>
          </>
        }
      >
        <form id="worktype-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField id="wt-code" label="Краткий код" required error={errors.code}>
              <input
                id="wt-code"
                type="text"
                maxLength={10}
                value={form.code}
                onChange={(e) => {
                  setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }));
                  setErrors((p) => ({ ...p, code: '' }));
                }}
                placeholder="ОЗЛ"
                className={`${errors.code ? inputErrorClass : inputBaseClass} font-mono`}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField id="wt-name" label="Наименование" required error={errors.name}>
                <input
                  id="wt-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, name: e.target.value }));
                    setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Например: Озеленение"
                  className={errors.name ? inputErrorClass : inputBaseClass}
                />
              </FormField>
            </div>
          </div>

          <FormField
            id="wt-days"
            label="Регламентный срок выполнения (дней)"
            required
            error={errors.standardDays}
            hint="Ориентировочный срок для планирования задач."
          >
            <input
              id="wt-days"
              type="number"
              min={1}
              max={365}
              value={form.standardDays}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  standardDays: e.target.value === '' ? 0 : Number(e.target.value),
                }))
              }
              className={errors.standardDays ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <FormField id="wt-desc" label="Описание">
            <textarea
              id="wt-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Типовой перечень мероприятий, относящихся к данному виду работ…"
              className={inputBaseClass}
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить вид работ?"
        description={
          deleteTarget
            ? `Подтвердите удаление вида работ «${deleteTarget.name}» (${deleteTarget.code}).`
            : ''
        }
        warningNote={
          deleteUsedCount > 0
            ? `Этот вид работ используется в зарегистрированных задачах (${deleteUsedCount}). Удаление будет отклонено до изменения типа работ в связанных задачах.`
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

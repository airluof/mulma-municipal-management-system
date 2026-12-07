import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import type { Tables } from '../types/database.types';
import { ObjectCondition } from '../types/entities';
import {
  formatDateRu,
  OBJECT_CONDITION_LABELS,
  OBJECT_CONDITION_TEXT_CLASS,
} from '../utils/formatters';

type InspectionRow = Tables<'object_inspections'>;

interface InspectionForm {
  objectId: string;
  employeeId: string;
  inspectionDate: string;
  condition: ObjectCondition;
  findings: string;
  recommendations: string;
}

const DEFAULT_FORM: InspectionForm = {
  objectId: '',
  employeeId: '',
  inspectionDate: new Date().toISOString().slice(0, 10),
  condition: ObjectCondition.Satisfactory,
  findings: '',
  recommendations: '',
};

const CONDITION_OPTIONS = [
  ObjectCondition.Good,
  ObjectCondition.Satisfactory,
  ObjectCondition.NeedsRepair,
  ObjectCondition.Critical,
];

export const InspectionsPage: React.FC = () => {
  const { snapshot, permissions, reload, notify } = useAppData();
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InspectionRow | null>(null);
  const [form, setForm] = useState<InspectionForm>(DEFAULT_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InspectionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadInspections = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from('object_inspections')
      .select('*')
      .order('inspection_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError(error.message);
      setInspections([]);
    } else {
      setInspections(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadInspections();
  }, [loadInspections]);

  const objectsById = useMemo(
    () => Object.fromEntries(snapshot.objects.map((item) => [item.id, item])),
    [snapshot.objects]
  );
  const settlementsById = useMemo(
    () => Object.fromEntries(snapshot.settlements.map((item) => [item.id, item])),
    [snapshot.settlements]
  );
  const employeesById = useMemo(
    () => Object.fromEntries(snapshot.employees.map((item) => [item.id, item])),
    [snapshot.employees]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return inspections;
    return inspections.filter((item) => {
      const object = objectsById[item.object_id];
      const employee = item.employee_id ? employeesById[item.employee_id] : undefined;
      return (
        (object?.name ?? '').toLowerCase().includes(query) ||
        (object?.address ?? '').toLowerCase().includes(query) ||
        (employee?.fullName ?? '').toLowerCase().includes(query) ||
        item.findings.toLowerCase().includes(query) ||
        item.recommendations.toLowerCase().includes(query) ||
        OBJECT_CONDITION_LABELS[item.condition as ObjectCondition].toLowerCase().includes(query)
      );
    });
  }, [inspections, search, objectsById, employeesById]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...DEFAULT_FORM,
      objectId: snapshot.objects[0]?.id ?? '',
      inspectionDate: new Date().toISOString().slice(0, 10),
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item: InspectionRow) => {
    setEditing(item);
    setForm({
      objectId: item.object_id,
      employeeId: item.employee_id ?? '',
      inspectionDate: item.inspection_date,
      condition: item.condition as ObjectCondition,
      findings: item.findings,
      recommendations: item.recommendations,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.objectId || !form.inspectionDate) {
      setFormError('Укажите объект благоустройства и дату осмотра.');
      return;
    }

    setSaving(true);
    setFormError('');
    const values = {
      object_id: form.objectId,
      employee_id: form.employeeId || null,
      inspection_date: form.inspectionDate,
      condition: form.condition,
      findings: form.findings.trim(),
      recommendations: form.recommendations.trim(),
    };

    try {
      const result = editing
        ? await supabase.from('object_inspections').update(values).eq('id', editing.id)
        : await supabase.from('object_inspections').insert(values);

      if (result.error) throw new Error(result.error.message);
      setFormOpen(false);
      await Promise.all([loadInspections(), reload()]);
      notify('success', editing ? 'Запись осмотра обновлена.' : 'Осмотр добавлен в журнал.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось сохранить осмотр.';
      setFormError(message);
      notify('error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('object_inspections')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);
      setDeleteTarget(null);
      await Promise.all([loadInspections(), reload()]);
      notify('success', 'Запись осмотра удалена.');
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Не удалось удалить запись.');
    } finally {
      setDeleting(false);
    }
  };

  const canAdd = permissions.canCreateOperational && snapshot.objects.length > 0;
  const hasActions = permissions.canEditOperational || permissions.canDeleteOperational;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">Осмотры объектов</h1>
          <p className="mt-1 text-sm text-[#64716B]">
            История проверок состояния объектов благоустройства, выявленных недостатков и рекомендаций
          </p>
        </div>
        {permissions.canCreateOperational && (
          <button
            type="button"
            onClick={openCreate}
            disabled={!canAdd || loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить осмотр</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#DCE1DC] rounded-md px-4 py-3">
          <div className="text-xs text-[#64716B]">Всего записей</div>
          <div className="mt-1 text-2xl font-semibold text-[#1B2420] tabular-nums">{inspections.length}</div>
        </div>
        <div className="bg-white border border-[#DCE1DC] rounded-md px-4 py-3">
          <div className="text-xs text-[#64716B]">Требуют внимания</div>
          <div className="mt-1 text-2xl font-semibold text-[#92400E] tabular-nums">
            {inspections.filter((item) => item.condition === ObjectCondition.NeedsRepair || item.condition === ObjectCondition.Critical).length}
          </div>
        </div>
        <div className="bg-white border border-[#DCE1DC] rounded-md px-4 py-3">
          <div className="text-xs text-[#64716B]">Зафиксировано за выбранный период</div>
          <div className="mt-1 text-2xl font-semibold text-[#1B2420] tabular-nums">{filtered.length}</div>
        </div>
      </div>

      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по объекту, сотруднику или результатам осмотра…"
            aria-label="Поиск по осмотрам"
            className={inputBaseClass + ' pl-9'}
          />
        </div>
        <div className="mt-2 text-xs text-[#64716B] font-mono tabular-nums">
          Показано записей: {filtered.length} из {inspections.length}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#DCE1DC] rounded-md p-8 text-sm text-[#64716B]">
          Загружаем историю осмотров…
        </div>
      ) : loadError ? (
        <div className="bg-white border border-[#FECACA] rounded-md p-6">
          <h2 className="text-sm font-semibold text-[#7F1D1D]">Не удалось загрузить осмотры</h2>
          <p className="mt-1 text-sm text-[#48544F]">{loadError}</p>
          <button type="button" onClick={() => void loadInspections()} className="mt-3 px-3 py-2 text-sm text-white bg-[#1B5E3F] rounded">
            Повторить
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={inspections.length === 0 ? 'Осмотров пока нет' : 'Подходящие записи не найдены'}
          description={inspections.length === 0
            ? 'Добавьте первую запись, чтобы начать вести историю проверок объектов.'
            : 'Измените поисковый запрос и попробуйте ещё раз.'}
          actionLabel={canAdd ? 'Добавить осмотр' : undefined}
          onAction={canAdd ? openCreate : undefined}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[950px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3 w-[115px]">Дата</th>
                  <th className="text-left px-4 py-3 min-w-[220px]">Объект</th>
                  <th className="text-left px-4 py-3 w-[150px]">Состояние</th>
                  <th className="text-left px-4 py-3 w-[180px]">Проверяющий</th>
                  <th className="text-left px-4 py-3">Выявленные недостатки и рекомендации</th>
                  {hasActions && <th className="text-right px-5 py-3 w-[110px]">Действия</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((item) => {
                  const object = objectsById[item.object_id];
                  const settlement = object ? settlementsById[object.settlementId] : undefined;
                  const employee = item.employee_id ? employeesById[item.employee_id] : undefined;
                  const condition = item.condition as ObjectCondition;
                  return (
                    <tr key={item.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="px-5 py-3.5 text-xs font-mono text-[#48544F] whitespace-nowrap align-top">
                        {formatDateRu(item.inspection_date)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-[#1B2420]">{object?.name ?? 'Объект не найден'}</div>
                        <div className="mt-0.5 text-xs text-[#64716B]">
                          {[settlement?.name, object?.address].filter(Boolean).join(' · ')}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs align-top">
                        <span className={OBJECT_CONDITION_TEXT_CLASS[condition]}>
                          {OBJECT_CONDITION_LABELS[condition]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#37433E] align-top">
                        {employee?.fullName ?? 'Не назначен'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#48544F] leading-relaxed align-top">
                        {item.findings && <div>{item.findings}</div>}
                        {item.recommendations && (
                          <div className="mt-1 text-[#64716B]">
                            <span className="font-medium">Рекомендация: </span>{item.recommendations}
                          </div>
                        )}
                        {!item.findings && !item.recommendations && 'Дополнительные сведения не указаны'}
                      </td>
                      {hasActions && (
                        <td className="px-5 py-3.5 align-top">
                          <div className="flex items-center justify-end gap-1">
                            {permissions.canEditOperational && (
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                aria-label="Изменить запись осмотра"
                                title="Изменить"
                                className="p-2 text-[#64716B] hover:text-[#1B5E3F] hover:bg-[#F0F2EF] rounded"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {permissions.canDeleteOperational && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                aria-label="Удалить запись осмотра"
                                title="Удалить"
                                className="p-2 text-[#64716B] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded"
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

      <div className="flex items-start gap-2 text-xs text-[#64716B]">
        <ClipboardCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <p>Каждый осмотр хранится отдельной записью и связан с объектом благоустройства и, при необходимости, с сотрудником. Изменения автоматически отражаются в журнале истории.</p>
      </div>

      <Modal
        open={formOpen}
        title={editing ? 'Редактирование осмотра' : 'Новый осмотр объекта'}
        subtitle="Результаты проверки состояния объекта благоустройства"
        onClose={() => { if (!saving) setFormOpen(false); }}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] rounded hover:bg-[#F0F2EF] disabled:opacity-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              form="inspection-form"
              disabled={saving || snapshot.objects.length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded disabled:opacity-50"
            >
              {saving ? 'Сохранение…' : 'Сохранить осмотр'}
            </button>
          </>
        }
      >
        <form id="inspection-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
              {formError}
            </div>
          )}
          <FormField id="inspection-object" label="Объект благоустройства" required>
            <select
              id="inspection-object"
              value={form.objectId}
              onChange={(event) => setForm((prev) => ({ ...prev, objectId: event.target.value }))}
              className={inputBaseClass}
              required
            >
              <option value="">Выберите объект</option>
              {snapshot.objects.map((object) => {
                const settlement = settlementsById[object.settlementId];
                return (
                  <option key={object.id} value={object.id}>
                    {object.name}{settlement ? ' — ' + settlement.name : ''}
                  </option>
                );
              })}
            </select>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="inspection-date" label="Дата осмотра" required>
              <input
                id="inspection-date"
                type="date"
                value={form.inspectionDate}
                onChange={(event) => setForm((prev) => ({ ...prev, inspectionDate: event.target.value }))}
                className={inputBaseClass}
                required
              />
            </FormField>
            <FormField id="inspection-employee" label="Проверяющий сотрудник">
              <select
                id="inspection-employee"
                value={form.employeeId}
                onChange={(event) => setForm((prev) => ({ ...prev, employeeId: event.target.value }))}
                className={inputBaseClass}
              >
                <option value="">Не назначен</option>
                {snapshot.employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id="inspection-condition" label="Состояние объекта" required>
            <select
              id="inspection-condition"
              value={form.condition}
              onChange={(event) => setForm((prev) => ({ ...prev, condition: event.target.value as ObjectCondition }))}
              className={inputBaseClass}
            >
              {CONDITION_OPTIONS.map((condition) => (
                <option key={condition} value={condition}>{OBJECT_CONDITION_LABELS[condition]}</option>
              ))}
            </select>
          </FormField>

          <FormField id="inspection-findings" label="Выявленные недостатки">
            <textarea
              id="inspection-findings"
              value={form.findings}
              onChange={(event) => setForm((prev) => ({ ...prev, findings: event.target.value }))}
              rows={3}
              className={inputBaseClass}
              placeholder="Опишите состояние объекта и обнаруженные проблемы"
            />
          </FormField>

          <FormField id="inspection-recommendations" label="Рекомендации">
            <textarea
              id="inspection-recommendations"
              value={form.recommendations}
              onChange={(event) => setForm((prev) => ({ ...prev, recommendations: event.target.value }))}
              rows={3}
              className={inputBaseClass}
              placeholder="Укажите рекомендуемые мероприятия"
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить запись осмотра?"
        description="Запись будет удалена из истории проверок. Это действие нельзя отменить."
        confirmLabel="Удалить"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => { if (!deleting) setDeleteTarget(null); }}
      />
    </div>
  );
};

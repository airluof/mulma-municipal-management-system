import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Drawer } from '../components/ui/Drawer';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  AmenityObject,
  AmenityObjectInput,
  ObjectCategory,
  ObjectCondition,
  ValidationErrors,
} from '../types/entities';
import { hasValidationErrors, validateAmenityObjectInput } from '../utils/analytics';
import {
  formatDateRu,
  formatSettlementLabel,
  getTodayIsoDate,
  OBJECT_CATEGORY_LABELS,
  OBJECT_CATEGORY_LIST,
  OBJECT_CONDITION_LABELS,
  OBJECT_CONDITION_TEXT_CLASS,
  TASK_STATUS_LABELS,
  TASK_STATUS_TEXT_CLASS,
} from '../utils/formatters';

const CONDITION_LIST: ObjectCondition[] = [
  ObjectCondition.Good,
  ObjectCondition.Satisfactory,
  ObjectCondition.NeedsRepair,
  ObjectCondition.Critical,
];

export const ObjectsPage: React.FC = () => {
  const {
    snapshot,
    permissions,
    navigate,
    pendingIntent,
    consumeIntent,
    createObject,
    updateObject,
    deleteObject,
    resetDemoData,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [settlementFilter, setSettlementFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ObjectCategory | ''>('');
  const [conditionFilter, setConditionFilter] = useState<ObjectCondition | ''>('');

  const [viewingId, setViewingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AmenityObject | null>(null);
  const [form, setForm] = useState<AmenityObjectInput>({
    name: '',
    settlementId: '',
    category: ObjectCategory.Roads,
    description: '',
    address: '',
    condition: ObjectCondition.Satisfactory,
    lastInspectionDate: getTodayIsoDate(),
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AmenityObject | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (pendingIntent?.settlementFilterId) {
      setSettlementFilter(pendingIntent.settlementFilterId);
      consumeIntent();
    }
  }, [pendingIntent, consumeIntent]);

  const settlementsById = useMemo(
    () => Object.fromEntries(snapshot.settlements.map((s) => [s.id, s])),
    [snapshot.settlements]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.objects.filter((obj) => {
      if (settlementFilter && obj.settlementId !== settlementFilter) return false;
      if (categoryFilter && obj.category !== categoryFilter) return false;
      if (conditionFilter && obj.condition !== conditionFilter) return false;
      if (q) {
        const setName = settlementsById[obj.settlementId]?.name.toLowerCase() ?? '';
        const catName = OBJECT_CATEGORY_LABELS[obj.category].toLowerCase();
        const hit =
          obj.name.toLowerCase().includes(q) ||
          obj.address.toLowerCase().includes(q) ||
          obj.description.toLowerCase().includes(q) ||
          setName.includes(q) ||
          catName.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [snapshot.objects, search, settlementFilter, categoryFilter, conditionFilter, settlementsById]);

  const hasActiveFilters = Boolean(
    search.trim() || settlementFilter || categoryFilter || conditionFilter
  );

  const resetFilters = () => {
    setSearch('');
    setSettlementFilter('');
    setCategoryFilter('');
    setConditionFilter('');
  };

  const viewing = useMemo(
    () => snapshot.objects.find((o) => o.id === viewingId) ?? null,
    [snapshot.objects, viewingId]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      settlementId: settlementFilter || snapshot.settlements[0]?.id || '',
      category: ObjectCategory.Roads,
      description: '',
      address: '',
      condition: ObjectCondition.Satisfactory,
      lastInspectionDate: getTodayIsoDate(),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (obj: AmenityObject) => {
    setEditing(obj);
    setForm({
      name: obj.name,
      settlementId: obj.settlementId,
      category: obj.category,
      description: obj.description,
      address: obj.address,
      condition: obj.condition,
      lastInspectionDate: obj.lastInspectionDate,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAmenityObjectInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateObject(editing.id, form);
      } else {
        await createObject(form);
      }
      setFormOpen(false);
    } catch {
      // Ошибка отображается уведомлением
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteObject(deleteTarget.id);
      if (viewingId === deleteTarget.id) setViewingId(null);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const deleteLinkedTasks = deleteTarget
    ? snapshot.tasks.filter((t) => t.objectId === deleteTarget.id).length
    : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
            Объекты благоустройства
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Реестр дорог, наружного освещения, общественных пространств, насаждений и прочих объектов
          </p>
        </div>
        {permissions.canCreateOperational && (
          <button
            type="button"
            onClick={openCreate}
            disabled={snapshot.settlements.length === 0}
            title={
              snapshot.settlements.length === 0
                ? 'Сначала добавьте хотя бы один населённый пункт'
                : undefined
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить объект</span>
          </button>
        )}
      </div>

      {/* Filters toolbar */}
      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Название, адрес, описание…"
              aria-label="Поиск объектов благоустройства"
              className={`${inputBaseClass} pl-9`}
            />
          </div>

          <select
            value={settlementFilter}
            onChange={(e) => setSettlementFilter(e.target.value)}
            aria-label="Фильтр по населённому пункту"
            className={inputBaseClass}
          >
            <option value="">Все населённые пункты</option>
            {snapshot.settlements.map((s) => (
              <option key={s.id} value={s.id}>
                {formatSettlementLabel(s.name, s.type)}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ObjectCategory | '')}
            aria-label="Фильтр по категории"
            className={inputBaseClass}
          >
            <option value="">Все категории</option>
            {OBJECT_CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {OBJECT_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value as ObjectCondition | '')}
            aria-label="Фильтр по состоянию"
            className={inputBaseClass}
          >
            <option value="">Любое состояние</option>
            {CONDITION_LIST.map((cond) => (
              <option key={cond} value={cond}>
                {OBJECT_CONDITION_LABELS[cond]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#64716B]">
          <span className="font-mono tabular-nums">
            Показано объектов: {filtered.length} из {snapshot.objects.length}
          </span>
          {hasActiveFilters && (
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

      {/* Registry table */}
      {snapshot.objects.length === 0 ? (
        <EmptyState
          title="Реестр объектов пуст"
          description={
            snapshot.settlements.length === 0
              ? 'Сначала добавьте населённые пункты или восстановите демонстрационный набор данных.'
              : 'Зарегистрируйте первый объект благоустройства, чтобы привязывать к нему осмотры и задачи.'
          }
          actionLabel={
            permissions.canCreateOperational && snapshot.settlements.length > 0
              ? 'Добавить объект'
              : permissions.canResetDemoData
                ? 'Заполнить демо-данными'
                : undefined
          }
          onAction={
            permissions.canCreateOperational && snapshot.settlements.length > 0
              ? openCreate
              : permissions.canResetDemoData
                ? () => void resetDemoData()
                : undefined
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="По выбранным условиям объектов не найдено"
          description="Измените параметры фильтрации или очистите строку поиска."
          secondaryLabel="Сбросить фильтры"
          onSecondary={resetFilters}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3">Объект и местоположение</th>
                  <th className="text-left px-4 py-3">Населённый пункт</th>
                  <th className="text-left px-4 py-3">Категория</th>
                  <th className="text-left px-4 py-3">Состояние</th>
                  <th className="text-left px-4 py-3">Последний осмотр</th>
                  <th className="text-right px-4 py-3">Задач</th>
                  <th className="text-right px-5 py-3 w-[132px]">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((obj) => {
                  const settlement = settlementsById[obj.settlementId];
                  const taskCount = snapshot.tasks.filter((t) => t.objectId === obj.id).length;
                  return (
                    <tr key={obj.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="px-5 py-3.5 max-w-[320px]">
                        <button
                          type="button"
                          onClick={() => setViewingId(obj.id)}
                          className="font-medium text-[#1B2420] hover:text-[#1B5E3F] hover:underline text-left block truncate max-w-full"
                        >
                          {obj.name}
                        </button>
                        <div className="text-xs text-[#64716B] truncate mt-0.5">{obj.address}</div>
                      </td>
                      <td className="px-4 py-3.5 text-[#37433E] whitespace-nowrap">
                        {settlement
                          ? formatSettlementLabel(settlement.name, settlement.type)
                          : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#48544F]">
                        {OBJECT_CATEGORY_LABELS[obj.category]}
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <span className={OBJECT_CONDITION_TEXT_CLASS[obj.condition]}>
                          {OBJECT_CONDITION_LABELS[obj.condition]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono tabular-nums text-[#48544F] whitespace-nowrap">
                        {formatDateRu(obj.lastInspectionDate)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                        {taskCount}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingId(obj.id)}
                            aria-label={`Просмотреть «${obj.name}»`}
                            className="p-1.5 text-[#48544F] hover:text-[#1B2420] hover:bg-[#EDF1EE] rounded transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {permissions.canEditOperational && (
                            <button
                              type="button"
                              onClick={() => openEdit(obj)}
                              aria-label={`Редактировать «${obj.name}»`}
                              className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteOperational && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(obj)}
                              aria-label={`Удалить «${obj.name}»`}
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
        kicker={viewing ? OBJECT_CATEGORY_LABELS[viewing.category] : undefined}
        title={viewing?.name ?? ''}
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
              {permissions.canCreateOperational ? (
                <button
                  type="button"
                  onClick={() => {
                    const objId = viewing.id;
                    setViewingId(null);
                    navigate('tasks', { openCreateTaskForObjectId: objId });
                  }}
                  className="px-3.5 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap"
                >
                  Создать задачу
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setViewingId(null)}
                  className="px-3.5 py-2 text-sm text-[#48544F] hover:text-[#1B2420]"
                >
                  Закрыть
                </button>
              )}
            </>
          ) : undefined
        }
      >
        {viewing && (() => {
          const settlement = settlementsById[viewing.settlementId];
          const linkedTasks = snapshot.tasks.filter((t) => t.objectId === viewing.id);
          return (
            <>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-b border-[#ECEFEC] pb-5">
                <div>
                  <dt className="text-xs text-[#64716B]">Населённый пункт</dt>
                  <dd className="mt-1 font-medium text-[#1B2420]">
                    {settlement
                      ? formatSettlementLabel(settlement.name, settlement.type)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Текущее состояние</dt>
                  <dd className={`mt-1 text-sm ${OBJECT_CONDITION_TEXT_CLASS[viewing.condition]}`}>
                    {OBJECT_CONDITION_LABELS[viewing.condition]}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#64716B]">Адрес / местоположение</dt>
                  <dd className="mt-1 text-[#1B2420]">{viewing.address}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Последний осмотр</dt>
                  <dd className="mt-1 font-mono tabular-nums text-[#1B2420]">
                    {formatDateRu(viewing.lastInspectionDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Карточка обновлена</dt>
                  <dd className="mt-1 font-mono tabular-nums text-xs text-[#48544F]">
                    {formatDateRu(viewing.updatedAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-medium text-[#64716B] mb-1.5">Описание объекта</h3>
                <p className="text-sm text-[#1B2420] leading-relaxed">
                  {viewing.description || 'Описание не заполнено.'}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#1B2420] mb-2">
                  Работы по объекту ({linkedTasks.length})
                </h3>
                {linkedTasks.length === 0 ? (
                  <p className="text-sm text-[#64716B]">
                    Зарегистрированных работ по этому объекту нет.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#ECEFEC] border border-[#DCE1DC] rounded">
                    {linkedTasks.map((t) => (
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
                        <div className="text-xs text-[#64716B] font-mono tabular-nums mt-0.5">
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

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editing ? 'Редактирование объекта' : 'Новый объект благоустройства'}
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
              form="object-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить' : 'Зарегистрировать'}
            </button>
          </>
        }
      >
        <form id="object-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <FormField id="obj-name" label="Наименование объекта" required error={errors.name}>
            <input
              id="obj-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                setErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Например: Линия освещения по ул. Садовая"
              className={errors.name ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              id="obj-settlement"
              label="Населённый пункт"
              required
              error={errors.settlementId}
            >
              <select
                id="obj-settlement"
                value={form.settlementId}
                onChange={(e) => {
                  setForm((p) => ({ ...p, settlementId: e.target.value }));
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

            <FormField id="obj-category" label="Категория" required>
              <select
                id="obj-category"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as ObjectCategory }))
                }
                className={inputBaseClass}
              >
                {OBJECT_CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {OBJECT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField
            id="obj-address"
            label="Адрес или ориентир местоположения"
            required
            error={errors.address}
          >
            <input
              id="obj-address"
              type="text"
              value={form.address}
              onChange={(e) => {
                setForm((p) => ({ ...p, address: e.target.value }));
                setErrors((p) => ({ ...p, address: '' }));
              }}
              placeholder="Например: д. Сосмаги, ул. Молодёжная, возле д. 12"
              className={errors.address ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="obj-condition" label="Текущее состояние" required>
              <select
                id="obj-condition"
                value={form.condition}
                onChange={(e) =>
                  setForm((p) => ({ ...p, condition: e.target.value as ObjectCondition }))
                }
                className={inputBaseClass}
              >
                {CONDITION_LIST.map((cond) => (
                  <option key={cond} value={cond}>
                    {OBJECT_CONDITION_LABELS[cond]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="obj-date"
              label="Дата последнего осмотра"
              required
              error={errors.lastInspectionDate}
            >
              <input
                id="obj-date"
                type="date"
                value={form.lastInspectionDate}
                onChange={(e) => {
                  setForm((p) => ({ ...p, lastInspectionDate: e.target.value }));
                  setErrors((p) => ({ ...p, lastInspectionDate: '' }));
                }}
                className={errors.lastInspectionDate ? inputErrorClass : inputBaseClass}
              />
            </FormField>
          </div>

          <FormField id="obj-desc" label="Описание и технические характеристики">
            <textarea
              id="obj-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Протяжённость, тип покрытия, количество опор или элементов…"
              className={inputBaseClass}
            />
          </FormField>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить объект благоустройства?"
        description={
          deleteTarget
            ? `Подтвердите удаление объекта «${deleteTarget.name}» из реестра.`
            : ''
        }
        warningNote={
          deleteLinkedTasks > 0
            ? `К этому объекту привязано задач: ${deleteLinkedTasks}. Для сохранения целостности журнала работ сначала удалите или переназначьте связанные задачи.`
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

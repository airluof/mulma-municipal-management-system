import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Drawer } from '../components/ui/Drawer';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  Settlement,
  SettlementInput,
  SettlementType,
  TaskStatus,
  ValidationErrors,
} from '../types/entities';
import { hasValidationErrors, validateSettlementInput } from '../utils/analytics';
import {
  formatDateRu,
  formatSettlementLabel,
  OBJECT_CONDITION_LABELS,
  OBJECT_CONDITION_TEXT_CLASS,
  TASK_STATUS_LABELS,
} from '../utils/formatters';

const DEFAULT_FORM: SettlementInput = {
  name: '',
  type: 'деревня',
  isAdminCenter: false,
  populationDemo: 100,
  areaKm2: 1.0,
  postalCode: '422731',
  description: '',
};

export const SettlementsPage: React.FC = () => {
  const {
    snapshot,
    permissions,
    navigate,
    createSettlement,
    updateSettlement,
    deleteSettlement,
    resetDemoData,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Settlement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<SettlementInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Settlement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.settlements.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        s.postalCode.includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [snapshot.settlements, search]);

  const viewing = useMemo(
    () => snapshot.settlements.find((s) => s.id === viewingId) ?? null,
    [snapshot.settlements, viewingId]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (item: Settlement) => {
    setEditing(item);
    setForm({
      name: item.name,
      type: item.type,
      isAdminCenter: item.isAdminCenter,
      populationDemo: item.populationDemo,
      areaKm2: item.areaKm2,
      postalCode: item.postalCode,
      description: item.description,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSettlementInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateSettlement(editing.id, form);
      } else {
        await createSettlement(form);
      }
      setFormOpen(false);
    } catch {
      // Уведомление об ошибке отображается через контекст
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSettlement(deleteTarget.id);
      if (viewingId === deleteTarget.id) setViewingId(null);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const getCounts = (id: string) => {
    const objects = snapshot.objects.filter((o) => o.settlementId === id);
    const tasks = snapshot.tasks.filter((t) => t.settlementId === id);
    const activeTasks = tasks.filter(
      (t) =>
        t.status === TaskStatus.New ||
        t.status === TaskStatus.InProgress ||
        t.status === TaskStatus.InReview
    );
    return { objects, tasks, activeTasks };
  };

  const deleteLinkedCount = deleteTarget
    ? snapshot.objects.filter((o) => o.settlementId === deleteTarget.id).length
    : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
            Населённые пункты
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Состав Мульминского сельского поселения · количественные характеристики носят учебный характер
          </p>
        </div>
        {permissions.canManageDirectories && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить населённый пункт</span>
          </button>
        )}
      </div>

      {/* Search bar */}
      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию, типу или индексу…"
            aria-label="Поиск населённых пунктов"
            className={`${inputBaseClass} pl-9`}
          />
        </div>
        <div className="text-xs text-[#64716B] font-mono tabular-nums whitespace-nowrap">
          Показано: {filtered.length} из {snapshot.settlements.length}
        </div>
      </div>

      {/* Table or Empty */}
      {snapshot.settlements.length === 0 ? (
        <EmptyState
          title="Список населённых пунктов пуст"
          description="Добавьте населённый пункт вручную или восстановите учебный набор из пяти населённых пунктов Мульминского поселения."
          actionLabel={permissions.canManageDirectories ? 'Добавить населённый пункт' : undefined}
          onAction={permissions.canManageDirectories ? openCreate : undefined}
          secondaryLabel={permissions.canResetDemoData ? 'Заполнить демо-данными' : undefined}
          onSecondary={permissions.canResetDemoData ? () => void resetDemoData() : undefined}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Совпадений не найдено"
          description="Попробуйте изменить поисковый запрос."
          secondaryLabel="Сбросить поиск"
          onSecondary={() => setSearch('')}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3">Наименование</th>
                  <th className="text-left px-4 py-3">Тип</th>
                  <th className="text-right px-4 py-3">Население (демо)</th>
                  <th className="text-right px-4 py-3">Площадь, км²</th>
                  <th className="text-left px-4 py-3">Индекс</th>
                  <th className="text-right px-4 py-3">Объекты</th>
                  <th className="text-right px-4 py-3">Активные работы</th>
                  <th className="text-right px-5 py-3 w-[132px]">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((item) => {
                  const counts = getCounts(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-[#F8FAF8] transition-colors">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setViewingId(item.id)}
                          className="font-medium text-[#1B2420] hover:text-[#1B5E3F] hover:underline text-left"
                        >
                          {item.name}
                        </button>
                        {item.isAdminCenter && (
                          <span className="ml-2 text-xs text-[#1B5E3F]">адм. центр</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[#48544F] capitalize">{item.type}</td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                        {item.populationDemo.toLocaleString('ru-RU')}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                        {item.areaKm2.toFixed(1)}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-xs text-[#48544F]">
                        {item.postalCode}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <button
                          type="button"
                          onClick={() => navigate('objects', { settlementFilterId: item.id })}
                          className="text-[#1B2420] hover:text-[#1B5E3F] hover:underline"
                          aria-label={`Перейти к объектам: ${item.name}`}
                        >
                          {counts.objects.length}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <button
                          type="button"
                          onClick={() => navigate('tasks', { settlementFilterId: item.id })}
                          className="text-[#1B5E3F] hover:underline font-medium"
                          aria-label={`Перейти к задачам: ${item.name}`}
                        >
                          {counts.activeTasks.length}
                        </button>
                        <span className="text-xs text-[#64716B]"> / {counts.tasks.length}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingId(item.id)}
                            aria-label={`Просмотреть «${item.name}»`}
                            className="p-1.5 text-[#48544F] hover:text-[#1B2420] hover:bg-[#EDF1EE] rounded transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {permissions.canManageDirectories && (
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              aria-label={`Редактировать «${item.name}»`}
                              className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteDirectories && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Удалить «${item.name}»`}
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
        kicker={
          viewing
            ? `Индекс ${viewing.postalCode}${viewing.isAdminCenter ? ' · Административный центр' : ''}`
            : undefined
        }
        title={viewing ? formatSettlementLabel(viewing.name, viewing.type) : ''}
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
          const { objects, tasks } = getCounts(viewing.id);
          return (
            <>
              <dl className="grid grid-cols-2 gap-4 text-sm border-b border-[#ECEFEC] pb-5">
                <div>
                  <dt className="text-xs text-[#64716B]">Тип</dt>
                  <dd className="mt-1 font-medium text-[#1B2420] capitalize">{viewing.type}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Почтовый индекс</dt>
                  <dd className="mt-1 font-mono tabular-nums text-[#1B2420]">
                    {viewing.postalCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Численность (учебн.)</dt>
                  <dd className="mt-1 font-mono tabular-nums text-[#1B2420]">
                    {viewing.populationDemo.toLocaleString('ru-RU')} чел.
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Площадь (учебн.)</dt>
                  <dd className="mt-1 font-mono tabular-nums text-[#1B2420]">
                    {viewing.areaKm2.toFixed(1)} км²
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64716B]">Обновлён</dt>
                  <dd className="mt-1 font-mono tabular-nums text-xs text-[#48544F]">
                    {formatDateRu(viewing.updatedAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-medium text-[#64716B] mb-1.5">Описание</h3>
                <p className="text-sm text-[#1B2420] leading-relaxed">
                  {viewing.description || 'Описание не заполнено.'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-[#1B2420]">
                    Объекты благоустройства ({objects.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingId(null);
                      navigate('objects', { settlementFilterId: viewing.id });
                    }}
                    className="text-xs font-medium text-[#1B5E3F] hover:underline"
                  >
                    Открыть в реестре
                  </button>
                </div>
                {objects.length === 0 ? (
                  <p className="text-sm text-[#64716B]">Связанных объектов нет.</p>
                ) : (
                  <ul className="divide-y divide-[#ECEFEC] border border-[#DCE1DC] rounded">
                    {objects.map((o) => (
                      <li key={o.id} className="px-3.5 py-2.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-[#1B2420] min-w-0 truncate">{o.name}</span>
                        <span
                          className={`text-xs whitespace-nowrap shrink-0 ${OBJECT_CONDITION_TEXT_CLASS[o.condition]}`}
                        >
                          {OBJECT_CONDITION_LABELS[o.condition]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-[#1B2420]">
                    Зарегистрированные работы ({tasks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingId(null);
                      navigate('tasks', { settlementFilterId: viewing.id });
                    }}
                    className="text-xs font-medium text-[#1B5E3F] hover:underline"
                  >
                    Открыть задачи
                  </button>
                </div>
                {tasks.length === 0 ? (
                  <p className="text-sm text-[#64716B]">Задач по населённому пункту нет.</p>
                ) : (
                  <ul className="divide-y divide-[#ECEFEC] border border-[#DCE1DC] rounded">
                    {tasks.slice(0, 6).map((t) => (
                      <li key={t.id} className="px-3.5 py-2.5 text-sm">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-xs text-[#64716B]">{t.number}</span>
                          <span className="text-xs text-[#48544F]">
                            {TASK_STATUS_LABELS[t.status]}
                          </span>
                        </div>
                        <div className="text-[#1B2420] mt-0.5 truncate">{t.title}</div>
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
        title={editing ? 'Редактирование населённого пункта' : 'Новый населённый пункт'}
        subtitle="Демонстрационная запись справочника территории."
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
              form="settlement-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить изменения' : 'Добавить'}
            </button>
          </>
        }
      >
        <form id="settlement-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <FormField id="set-name" label="Название" required error={errors.name}>
                <input
                  id="set-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }));
                    setErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  placeholder="Например: Новая Мульма"
                  className={errors.name ? inputErrorClass : inputBaseClass}
                />
              </FormField>
            </div>
            <FormField id="set-type" label="Тип" required>
              <select
                id="set-type"
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, type: e.target.value as SettlementType }))
                }
                className={inputBaseClass}
              >
                <option value="село">село</option>
                <option value="деревня">деревня</option>
                <option value="посёлок">посёлок</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              id="set-pop"
              label="Население (демо)"
              required
              error={errors.populationDemo}
            >
              <input
                id="set-pop"
                type="number"
                min={0}
                value={form.populationDemo}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    populationDemo: e.target.value === '' ? 0 : Number(e.target.value),
                  }))
                }
                className={errors.populationDemo ? inputErrorClass : inputBaseClass}
              />
            </FormField>
            <FormField id="set-area" label="Площадь, км²" required error={errors.areaKm2}>
              <input
                id="set-area"
                type="number"
                min={0.1}
                step={0.1}
                value={form.areaKm2}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    areaKm2: e.target.value === '' ? 0 : Number(e.target.value),
                  }))
                }
                className={errors.areaKm2 ? inputErrorClass : inputBaseClass}
              />
            </FormField>
            <FormField id="set-zip" label="Почтовый индекс" required error={errors.postalCode}>
              <input
                id="set-zip"
                type="text"
                maxLength={6}
                value={form.postalCode}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, postalCode: e.target.value }));
                  setErrors((prev) => ({ ...prev, postalCode: '' }));
                }}
                placeholder="422731"
                className={errors.postalCode ? inputErrorClass : inputBaseClass}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#1B2420] select-none cursor-pointer">
            <input
              type="checkbox"
              checked={form.isAdminCenter}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isAdminCenter: e.target.checked }))
              }
              className="w-4 h-4 accent-[#1B5E3F] rounded"
            />
            <span>Административный центр сельского поселения</span>
          </label>

          <FormField id="set-desc" label="Описание территории">
            <textarea
              id="set-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Краткая характеристика улично-дорожной сети и особенностей благоустройства…"
              className={inputBaseClass}
            />
          </FormField>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить населённый пункт?"
        description={
          deleteTarget
            ? `Вы действительно хотите удалить «${deleteTarget.type} ${deleteTarget.name}» из справочника?`
            : ''
        }
        warningNote={
          deleteLinkedCount > 0
            ? `К этому населённому пункту привязано объектов благоустройства: ${deleteLinkedCount}. Удаление будет заблокировано для сохранения целостности данных — сначала удалите или перенесите связанные объекты.`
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

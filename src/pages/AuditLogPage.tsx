import React, { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { inputBaseClass } from '../components/ui/FormField';
import { useAppData } from '../context/AppDataContext';
import { AuditActionType, AuditEntityType } from '../types/entities';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TEXT_CLASS,
  AUDIT_ENTITY_LABELS,
  formatDateTimeRu,
  USER_ROLE_LABELS,
} from '../utils/formatters';

const ACTION_TYPES: AuditActionType[] = [
  AuditActionType.Create,
  AuditActionType.Update,
  AuditActionType.Delete,
  AuditActionType.StatusChange,
  AuditActionType.AssigneeChange,
  AuditActionType.System,
];

const ENTITY_TYPES: AuditEntityType[] = [
  'task',
  'object',
  'settlement',
  'work_type',
  'employee',
  'inspection',
  'user',
  'system',
];

export const AuditLogPage: React.FC = () => {
  const { snapshot } = useAppData();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditActionType | ''>('');
  const [entityFilter, setEntityFilter] = useState<AuditEntityType | ''>('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.auditLogs.filter((entry) => {
      if (actionFilter && entry.actionType !== actionFilter) return false;
      if (entityFilter && entry.entityType !== entityFilter) return false;
      if (q) {
        return (
          entry.description.toLowerCase().includes(q) ||
          entry.entityTitle.toLowerCase().includes(q) ||
          entry.actorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [snapshot.auditLogs, search, actionFilter, entityFilter]);

  const hasFilters = Boolean(search.trim() || actionFilter || entityFilter);

  const resetFilters = () => {
    setSearch('');
    setActionFilter('');
    setEntityFilter('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
          История изменений
        </h1>
        <p className="mt-1 text-sm text-[#64716B]">
          Автоматический журнал операций создания, редактирования, удаления, смены статусов и назначения ответственных
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE1DC] rounded-md p-3.5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64716B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по описанию, объекту, автору…"
              aria-label="Поиск по журналу изменений"
              className={`${inputBaseClass} pl-9`}
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AuditActionType | '')}
            aria-label="Фильтр по типу операции"
            className={inputBaseClass}
          >
            <option value="">Все типы операций</option>
            {ACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {AUDIT_ACTION_LABELS[type]}
              </option>
            ))}
          </select>

          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value as AuditEntityType | '')}
            aria-label="Фильтр по разделу"
            className={inputBaseClass}
          >
            <option value="">Все разделы</option>
            {ENTITY_TYPES.map((entity) => (
              <option key={entity} value={entity}>
                {AUDIT_ENTITY_LABELS[entity]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#64716B]">
          <span className="font-mono tabular-nums">
            Записей в журнале: {filtered.length} из {snapshot.auditLogs.length}
          </span>
          {hasFilters && (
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

      {snapshot.auditLogs.length === 0 ? (
        <EmptyState
          title="Журнал изменений пуст"
          description="Все новые действия пользователей (создание, правка, смена статуса, назначение, удаление) будут автоматически записываться сюда."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Подходящих записей не найдено"
          description="Измените выбранный тип операции или очистите строку поиска."
          secondaryLabel="Сбросить фильтры"
          onSecondary={resetFilters}
        />
      ) : (
        <div className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-3 w-[155px]">Дата и время</th>
                  <th className="text-left px-4 py-3 w-[170px]">Тип операции</th>
                  <th className="text-left px-4 py-3 w-[170px]">Раздел / запись</th>
                  <th className="text-left px-4 py-3">Описание изменения</th>
                  <th className="text-left px-5 py-3 w-[190px]">Пользователь</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F8FAF8] transition-colors">
                    <td className="px-5 py-3 text-xs font-mono tabular-nums text-[#48544F] whitespace-nowrap align-top">
                      {formatDateTimeRu(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap align-top">
                      <span className={AUDIT_ACTION_TEXT_CLASS[entry.actionType]}>
                        {AUDIT_ACTION_LABELS[entry.actionType]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs align-top">
                      <div className="text-[#64716B]">
                        {AUDIT_ENTITY_LABELS[entry.entityType]}
                      </div>
                      <div className="font-mono text-[#1B2420] mt-0.5 truncate max-w-[160px]">
                        {entry.entityTitle}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-[#1B2420] leading-snug align-top">
                      {entry.description}
                    </td>
                    <td className="px-5 py-3 text-xs align-top whitespace-nowrap">
                      <div className="text-[#1B2420]">
                        {entry.actorName.split(' ').slice(0, 2).join(' ')}
                      </div>
                      <div className="text-[#64716B] mt-0.5">
                        {USER_ROLE_LABELS[entry.actorRole]}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

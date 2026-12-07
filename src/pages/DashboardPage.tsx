import React from 'react';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { useAppData } from '../context/AppDataContext';
import { TaskStatus } from '../types/entities';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TEXT_CLASS,
  formatDateTimeRu,
  formatSettlementLabel,
  OBJECT_CATEGORY_LABELS,
  TASK_STATUS_LABELS,
  TASK_STATUS_TEXT_CLASS,
} from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const { snapshot, stats, navigate, permissions, resetDemoData } = useAppData();

  const isCompletelyEmpty =
    snapshot.settlements.length === 0 &&
    snapshot.objects.length === 0 &&
    snapshot.tasks.length === 0;

  if (isCompletelyEmpty) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
            Сводка по благоустройству
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Мульминское сельское поселение · Высокогорский район, Республика Татарстан
          </p>
        </div>
        <EmptyState
          title="Реестры сейчас пусты"
          description="Демонстрационные данные были очищены. Вы можете заполнить систему учебными записями заново или начать ввод вручную с раздела «Населённые пункты»."
          actionLabel={permissions.canResetDemoData ? 'Заполнить демо-данными' : undefined}
          onAction={permissions.canResetDemoData ? () => void resetDemoData() : undefined}
          secondaryLabel="Открыть населённые пункты"
          onSecondary={() => navigate('settlements')}
        />
      </div>
    );
  }

  const recentLogs = snapshot.auditLogs.slice(0, 7);

  const statusRows: Array<{ status: TaskStatus; count: number; barColor: string }> = [
    { status: TaskStatus.New, count: stats.newTasks, barColor: 'bg-[#2B4C7E]' },
    { status: TaskStatus.InProgress, count: stats.inProgressTasks, barColor: 'bg-[#1B5E3F]' },
    { status: TaskStatus.InReview, count: stats.inReviewTasks, barColor: 'bg-[#A16207]' },
    { status: TaskStatus.Completed, count: stats.completedTasks, barColor: 'bg-[#166534]' },
    { status: TaskStatus.Cancelled, count: stats.cancelledTasks, barColor: 'bg-[#8B9791]' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight text-balance">
            Сводка по благоустройству
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            Мульминское сельское поселение · {stats.totalSettlements} нас. пунктов ·{' '}
            {stats.activeEmployees} активных сотрудников · учебные демонстрационные данные
          </p>
        </div>
      </div>

      {/* Primary KPI Strip — single flat ledger surface with exact 1px hairlines */}
      <section
        aria-label="Основные показатели"
        className="bg-[#DCE1DC] border border-[#DCE1DC] rounded-md overflow-hidden grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-px"
      >
        <button
          type="button"
          onClick={() => navigate('objects')}
          className="bg-white p-4 sm:p-5 text-left hover:bg-[#F8FAF8] transition-colors flex flex-col"
        >
          <span className="text-xs font-medium text-[#64716B] leading-snug">Всего объектов</span>
          <span className="mt-2.5 text-3xl font-semibold font-mono tabular-nums text-[#1B2420] leading-none">
            {stats.totalObjects}
          </span>
          <span className="mt-2.5 text-xs text-[#48544F] tabular-nums leading-snug">
            {stats.objectsNeedingAttention > 0
              ? `Требуют внимания: ${stats.objectsNeedingAttention}`
              : 'В нормативном состоянии'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('tasks', { statusFilter: 'all' })}
          className="bg-white p-4 sm:p-5 text-left hover:bg-[#F8FAF8] transition-colors flex flex-col"
        >
          <span className="text-xs font-medium text-[#64716B] leading-snug">Всего работ и задач</span>
          <span className="mt-2.5 text-3xl font-semibold font-mono tabular-nums text-[#1B2420] leading-none">
            {stats.totalTasks}
          </span>
          <span className="mt-2.5 text-xs tabular-nums text-[#48544F] leading-snug">
            {stats.overdueTasks > 0 ? (
              <span className="text-[#991B1B] font-medium">
                Просрочено: {stats.overdueTasks}
              </span>
            ) : (
              'Без просрочек'
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('tasks', { statusFilter: TaskStatus.New })}
          className="bg-white p-4 sm:p-5 text-left hover:bg-[#F8FAF8] transition-colors flex flex-col"
        >
          <span className="text-xs font-medium text-[#64716B] leading-snug">Новые работы</span>
          <span className="mt-2.5 text-3xl font-semibold font-mono tabular-nums text-[#1E3A5F] leading-none">
            {stats.newTasks}
          </span>
          <span className="mt-2.5 text-xs text-[#48544F] leading-snug">Ожидают начала</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('tasks', { statusFilter: TaskStatus.InProgress })}
          className="bg-white p-4 sm:p-5 text-left hover:bg-[#F8FAF8] transition-colors flex flex-col"
        >
          <span className="text-xs font-medium text-[#64716B] leading-snug">В процессе</span>
          <span className="mt-2.5 text-3xl font-semibold font-mono tabular-nums text-[#1B5E3F] leading-none">
            {stats.activeProcessTasks}
          </span>
          <span className="mt-2.5 text-xs text-[#48544F] tabular-nums leading-snug">
            В работе: {stats.inProgressTasks} · Проверка: {stats.inReviewTasks}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('tasks', { statusFilter: TaskStatus.Completed })}
          className="bg-white p-4 sm:p-5 text-left hover:bg-[#F8FAF8] transition-colors flex flex-col col-span-2 sm:col-span-2 xl:col-span-1"
        >
          <span className="text-xs font-medium text-[#64716B] leading-snug">Завершённые работы</span>
          <span className="mt-2.5 text-3xl font-semibold font-mono tabular-nums text-[#166534] leading-none">
            {stats.completedTasks}
          </span>
          <span className="mt-2.5 text-xs text-[#48544F] tabular-nums leading-snug">
            Доля выполнения: {stats.completionRate}%
          </span>
        </button>
      </section>

      {/* Settlement statistics table — primary visual anchor */}
      <section className="bg-white border border-[#DCE1DC] rounded-md">
        <div className="px-5 py-4 border-b border-[#DCE1DC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1B2420]">
              Статистика по населённым пунктам
            </h2>
            <p className="text-xs text-[#64716B] mt-0.5">
              Нажмите на населённый пункт, чтобы перейти к его объектам или задачам.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('settlements')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B5E3F] hover:text-[#144930] transition-colors whitespace-nowrap"
          >
            <span>Справочник поселения</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                <th className="text-left px-5 py-3">Населённый пункт</th>
                <th className="text-right px-4 py-3">Объекты</th>
                <th className="text-right px-4 py-3">Всего работ</th>
                <th className="text-right px-4 py-3">Новые</th>
                <th className="text-right px-4 py-3">В процессе</th>
                <th className="text-right px-4 py-3">Выполнено</th>
                <th className="text-left px-5 py-3 w-[180px]">Доля выполнения</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFEC]">
              {stats.bySettlement.map((row) => {
                const planned = row.totalTasks - row.cancelledTasks;
                const pct = planned > 0 ? Math.round((row.completedTasks / planned) * 100) : 0;
                const inProcess = row.inProgressTasks + row.inReviewTasks;

                return (
                  <tr
                    key={row.settlementId}
                    className="hover:bg-[#F8FAF8] transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-baseline gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('objects', { settlementFilterId: row.settlementId })
                          }
                          className="font-medium text-[#1B2420] hover:text-[#1B5E3F] hover:underline text-left"
                        >
                          {formatSettlementLabel(row.settlementName, row.settlementType)}
                        </button>
                        {row.isAdminCenter && (
                          <span className="text-xs text-[#64716B]">адм. центр</span>
                        )}
                      </div>
                      {row.objectsNeedingAttention > 0 && (
                        <div className="text-xs text-[#92400E] mt-0.5 tabular-nums">
                          Объектов с дефектами: {row.objectsNeedingAttention}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('objects', { settlementFilterId: row.settlementId })
                        }
                        className="hover:text-[#1B5E3F] hover:underline"
                        aria-label={`Объекты в ${row.settlementName}: ${row.objectsCount}`}
                      >
                        {row.objectsCount}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B2420]">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('tasks', { settlementFilterId: row.settlementId })
                        }
                        className="hover:text-[#1B5E3F] hover:underline"
                        aria-label={`Работы в ${row.settlementName}: ${row.totalTasks}`}
                      >
                        {row.totalTasks}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1E3A5F]">
                      {row.newTasks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1B5E3F]">
                      {inProcess}
                      {row.overdueTasks > 0 && (
                        <span className="ml-1.5 text-xs text-[#991B1B]" title="Просрочено">
                          ({row.overdueTasks} проср.)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#166534]">
                      {row.completedTasks}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 bg-[#E6EAE6] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#1B5E3F] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#48544F] w-9 text-right">
                          {planned > 0 ? `${pct}%` : '—'}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Secondary analytical split: Categories & Statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-[#DCE1DC] rounded-md flex flex-col">
          <div className="px-5 py-4 border-b border-[#DCE1DC] flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1B2420]">
              Объекты по категориям
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#64716B]">
              Всего: {stats.totalObjects}
            </span>
          </div>
          <div className="p-5 space-y-3.5 flex-1">
            {stats.byCategory.map((row) => (
              <div key={row.category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-[#1B2420] truncate">
                    {OBJECT_CATEGORY_LABELS[row.category]}
                  </span>
                  <span className="text-xs text-[#48544F] font-mono tabular-nums whitespace-nowrap shrink-0">
                    {row.count} ({row.sharePercent}%)
                    {row.needsAttentionCount > 0 && (
                      <span className="text-[#92400E] ml-2">
                        · ремонт: {row.needsAttentionCount}
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-1.5 bg-[#E6EAE6] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#365949]"
                    style={{ width: `${row.sharePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#DCE1DC] rounded-md flex flex-col">
          <div className="px-5 py-4 border-b border-[#DCE1DC] flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1B2420]">
              Структура работ по статусам
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#64716B]">
              Всего: {stats.totalTasks}
            </span>
          </div>
          <div className="p-5 space-y-3.5 flex-1">
            {statusRows.map((row) => {
              const share =
                stats.totalTasks > 0 ? Math.round((row.count / stats.totalTasks) * 100) : 0;
              return (
                <button
                  key={row.status}
                  type="button"
                  onClick={() => navigate('tasks', { statusFilter: row.status })}
                  className="w-full text-left space-y-1.5 group"
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span
                      className={`${TASK_STATUS_TEXT_CLASS[row.status]} group-hover:underline`}
                    >
                      {TASK_STATUS_LABELS[row.status]}
                    </span>
                    <span className="text-xs text-[#48544F] font-mono tabular-nums">
                      {row.count} ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#E6EAE6] rounded-sm overflow-hidden">
                    <div className={`h-full ${row.barColor}`} style={{ width: `${share}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent audit log entries */}
      <section className="bg-white border border-[#DCE1DC] rounded-md">
        <div className="px-5 py-4 border-b border-[#DCE1DC] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#1B2420]">Последние изменения</h2>
          <button
            type="button"
            onClick={() => navigate('audit-log')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B5E3F] hover:text-[#144930] transition-colors whitespace-nowrap"
          >
            <span>Открыть весь журнал ({snapshot.auditLogs.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="px-5 py-8 text-sm text-[#64716B] text-center">
            Записей об изменениях пока нет.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                  <th className="text-left px-5 py-2.5 w-[150px]">Дата и время</th>
                  <th className="text-left px-4 py-2.5 w-[170px]">Операция</th>
                  <th className="text-left px-4 py-2.5">Описание изменения</th>
                  <th className="text-left px-5 py-2.5 w-[190px]">Пользователь</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAF8] transition-colors">
                    <td className="px-5 py-3 text-xs font-mono tabular-nums text-[#64716B] whitespace-nowrap">
                      {formatDateTimeRu(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className={AUDIT_ACTION_TEXT_CLASS[log.actionType]}>
                        {AUDIT_ACTION_LABELS[log.actionType]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-[#1B2420]">{log.description}</td>
                    <td className="px-5 py-3 text-xs text-[#48544F] whitespace-nowrap">
                      {log.actorName.split(' ').slice(0, 2).join(' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

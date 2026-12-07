import React, { useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2, UserCheck } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { DemoUser, DemoUserInput, UserRole, ValidationErrors } from '../types/entities';
import { hasValidationErrors, validateDemoUserInput } from '../utils/analytics';
import {
  formatDateTimeRu,
  USER_ROLE_DESCRIPTIONS,
  USER_ROLE_LABELS,
} from '../utils/formatters';

const ROLE_LIST: UserRole[] = [UserRole.Admin, UserRole.Staff, UserRole.Viewer];

const PERMISSION_MATRIX: Array<{
  capability: string;
  admin: string;
  staff: string;
  viewer: string;
}> = [
  {
    capability: 'Просмотр сводки, реестров и журнала изменений',
    admin: 'Да',
    staff: 'Да',
    viewer: 'Да',
  },
  {
    capability: 'Создание и редактирование объектов и задач',
    admin: 'Да',
    staff: 'Да',
    viewer: 'Нет',
  },
  {
    capability: 'Изменение статусов задач и назначение исполнителей',
    admin: 'Да',
    staff: 'Да',
    viewer: 'Нет',
  },
  {
    capability: 'Удаление объектов и задач',
    admin: 'Да',
    staff: 'Нет',
    viewer: 'Нет',
  },
  {
    capability: 'Ведение справочников (нас. пункты, виды работ, сотрудники)',
    admin: 'Да',
    staff: 'Только просмотр',
    viewer: 'Только просмотр',
  },
  {
    capability: 'Управление пользователями, ролями и демо-данными',
    admin: 'Да',
    staff: 'Нет',
    viewer: 'Нет',
  },
];

export const UsersRolesPage: React.FC = () => {
  const {
    snapshot,
    currentUser,
    permissions,
    storageMode,
    storageModeLabel,
    switchDemoUser,
    notify,
    createUser,
    updateUser,
    deleteUser,
    resetDemoData,
    clearAllData,
  } = useAppData();

  const isSupabase = storageMode === 'supabase';
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DemoUser | null>(null);
  const [form, setForm] = useState<DemoUserInput>({
    fullName: '',
    login: '',
    role: UserRole.Staff,
    position: '',
    email: '',
    isActive: true,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DemoUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [dataBusy, setDataBusy] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      login: '',
      role: UserRole.Staff,
      position: '',
      email: '',
      isActive: true,
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (user: DemoUser) => {
    setEditing(user);
    setForm({
      fullName: user.fullName,
      login: user.login,
      role: user.role,
      position: user.position,
      email: user.email,
      isActive: user.isActive,
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateDemoUserInput(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    if (isSupabase && editing?.id === currentUser.id && (!form.isActive || form.role !== currentUser.role)) {
      notify('error', 'Нельзя отключить собственную учётную запись или изменить собственную роль.');
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await updateUser(editing.id, form);
      } else {
        await createUser(form);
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
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleResetDemo = async () => {
    setDataBusy(true);
    try {
      await resetDemoData();
      setConfirmResetOpen(false);
    } finally {
      setDataBusy(false);
    }
  };

  const handleClearDemo = async () => {
    setDataBusy(true);
    try {
      await clearAllData();
      setConfirmClearOpen(false);
    } finally {
      setDataBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1B2420] tracking-tight">
            Пользователи и роли
          </h1>
          <p className="mt-1 text-sm text-[#64716B]">
            {isSupabase
              ? 'Учётные записи Supabase Auth и назначенные им роли доступа'
              : 'Демонстрационная авторизация, матрица прав доступа и управление учебным хранилищем данных'}
          </p>
        </div>
        {permissions.canManageUsers && !isSupabase && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить пользователя</span>
          </button>
        )}
      </div>

      {/* Explicit calm notice about demo auth */}
      <section className="bg-white border border-[#DCE1DC] rounded-md px-5 py-4 text-sm text-[#37433E] leading-relaxed">
        {isSupabase ? (
          <>
            <span className="font-semibold text-[#1B2420]">Supabase Auth включён.</span>{' '}
            Учётные записи создаются администратором в Supabase Dashboard → Authentication → Users. После создания профиль автоматически появляется в таблице profiles и получает роль viewer с отключённым доступом. Администратор может назначить роль и активировать профиль кнопкой редактирования.
          </>
        ) : (
          <>
            <span className="font-semibold text-[#1B2420]">Демонстрационный режим доступа.</span>{' '}
            Учебное переключение ролей без паролей используется только для проверки интерфейса и не является защищённой системой аутентификации.
          </>
        )}
      </section>

      {/* Users table */}
      <section className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCE1DC] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1B2420]">
            {isSupabase ? `Учётные записи Supabase (${snapshot.users.length})` : `Демонстрационные профили (${snapshot.users.length})`}
          </h2>
          <span className="text-xs text-[#64716B]">
            Текущий профиль:{' '}
            <strong className="font-medium text-[#1B2420]">{currentUser.fullName}</strong> (
            {USER_ROLE_LABELS[currentUser.role]})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className={`w-full text-sm border-collapse ${isSupabase ? (permissions.canManageUsers ? 'min-w-[850px]' : 'min-w-[700px]') : 'min-w-[860px]'}`}>
            <thead>
              <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                <th className="text-left px-5 py-3">Пользователь</th>
                <th className="text-left px-4 py-3">{isSupabase ? 'E-mail для входа' : 'Демо-логин'}</th>
                <th className="text-left px-4 py-3">Роль</th>
                <th className="text-left px-4 py-3">Статус</th>
                <th className="text-left px-4 py-3 whitespace-nowrap">{isSupabase ? 'Дата создания' : 'Последняя активность (демо)'}</th>
                {(permissions.canManageUsers || !isSupabase) && <th className="text-right px-5 py-3 w-[150px]">Действия</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFEC]">
              {snapshot.users.map((user) => {
                const isCurrent = user.id === currentUser.id;
                return (
                  <tr
                    key={user.id}
                    className={isCurrent ? 'bg-[#F2F6F3]' : 'hover:bg-[#F8FAF8] transition-colors'}
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#1B2420]">{user.fullName}</div>
                      <div className="text-xs text-[#64716B] mt-0.5">
                        {user.position} · {user.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#37433E]">{user.login}</td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#1B5E3F]">
                      {USER_ROLE_LABELS[user.role]}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className={user.isActive ? 'text-[#166534]' : 'text-[#64716B]'}>
                        {user.isActive ? 'Активен' : 'Отключён'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono tabular-nums text-[#64716B] whitespace-nowrap">
                      {formatDateTimeRu(user.lastDemoLoginAt)}
                    </td>
                    {(permissions.canManageUsers || !isSupabase) && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isSupabase && (
                            <button
                              type="button"
                              disabled={isCurrent || !user.isActive}
                              onClick={() => void switchDemoUser(user.id)}
                              aria-label={`Выбрать профиль ${user.fullName}`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                                isCurrent
                                  ? 'text-[#1B5E3F] bg-white border border-[#1B5E3F]/30 cursor-default'
                                  : 'text-[#1B2420] bg-white border border-[#C4CCC5] hover:bg-[#F0F2EF] disabled:opacity-45'
                              }`}
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{isCurrent ? 'Текущий' : 'Выбрать профиль'}</span>
                            </button>
                          )}
                          {permissions.canManageUsers && (
                            <button
                              type="button"
                              onClick={() => openEdit(user)}
                              aria-label={`Изменить профиль «${user.fullName}»`}
                              className="p-1.5 text-[#48544F] hover:text-[#1B5E3F] hover:bg-[#EDF1EE] rounded transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {!isSupabase && permissions.canManageUsers && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(user)}
                              aria-label={`Удалить пользователя «${user.fullName}»`}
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
      </section>

      {/* Role matrix */}
      <section className="bg-white border border-[#DCE1DC] rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCE1DC]">
          <h2 className="text-base font-semibold text-[#1B2420]">Матрица ролей и полномочий</h2>
          <p className="text-xs text-[#64716B] mt-0.5">
            Демонстрационное разграничение действий в интерфейсе системы.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DCE1DC] border-b border-[#DCE1DC]">
          {ROLE_LIST.map((role) => (
            <div key={role} className="p-5">
              <div className="text-sm font-semibold text-[#1B2420]">{USER_ROLE_LABELS[role]}</div>
              <p className="mt-1.5 text-xs text-[#48544F] leading-relaxed">
                {USER_ROLE_DESCRIPTIONS[role]}
              </p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#DCE1DC] bg-[#F8F9F7] text-xs font-medium text-[#48544F]">
                <th className="text-left px-5 py-2.5">Операция</th>
                <th className="text-left px-4 py-2.5 w-[150px]">Администратор</th>
                <th className="text-left px-4 py-2.5 w-[150px]">Сотрудник</th>
                <th className="text-left px-4 py-2.5 w-[150px]">Наблюдатель</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFEC] text-xs">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="px-5 py-3 text-sm text-[#1B2420]">{row.capability}</td>
                  <td className="px-4 py-3 font-medium text-[#166534]">{row.admin}</td>
                  <td
                    className={`px-4 py-3 ${
                      row.staff === 'Да' ? 'text-[#166534] font-medium' : 'text-[#64716B]'
                    }`}
                  >
                    {row.staff}
                  </td>
                  <td
                    className={`px-4 py-3 ${
                      row.viewer === 'Да' ? 'text-[#166534] font-medium' : 'text-[#64716B]'
                    }`}
                  >
                    {row.viewer}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Demo data management is only available in localStorage mode */}
      {!isSupabase && <section className="bg-white border border-[#DCE1DC] rounded-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#1B2420]">
            Управление демонстрационными данными
          </h2>
          <p className="text-sm text-[#48544F]">
            Текущий источник данных: <span className="font-mono text-xs">{storageModeLabel}</span>.
            Вы можете полностью очистить реестры для проверки пустых состояний или повторно заполнить систему учебными записями.
          </p>
          {!permissions.canResetDemoData && (
            <p className="text-xs text-[#92400E]">
              Для очистки и повторного заполнения переключитесь на роль «Администратор».
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!permissions.canResetDemoData}
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#1B2420] bg-white border border-[#C4CCC5] hover:bg-[#F0F2EF] rounded transition-colors disabled:opacity-45 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Заполнить демо-данными</span>
          </button>
          <button
            type="button"
            disabled={!permissions.canResetDemoData}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#991B1B] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded transition-colors disabled:opacity-45 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Очистить все данные</span>
          </button>
        </div>
      </section>}

      {/* Create / Edit user modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={isSupabase ? 'Изменение профиля пользователя' : editing ? 'Редактирование демо-пользователя' : 'Новый демо-пользователь'}
        subtitle={isSupabase
          ? 'Изменения роли и активности сразу применяются политиками доступа PostgreSQL.'
          : 'Учётная запись используется только для демонстрации ролевой модели.'}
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
              form="user-form"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] hover:bg-[#144930] rounded transition-colors disabled:opacity-50"
            >
              {submitting ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <FormField id="usr-name" label="ФИО (учебные данные)" required error={errors.fullName}>
            <input
              id="usr-name"
              type="text"
              value={form.fullName}
              onChange={(e) => {
                setForm((p) => ({ ...p, fullName: e.target.value }));
                setErrors((p) => ({ ...p, fullName: '' }));
              }}
              placeholder="Сидоров Павел Игоревич"
              className={errors.fullName ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="usr-login" label={isSupabase ? 'E-mail для входа' : 'Логин'} required error={errors.login}>
              <input
                id="usr-login"
                type="text"
                value={form.login}
                onChange={(e) => {
                  setForm((p) => ({ ...p, login: e.target.value }));
                  setErrors((p) => ({ ...p, login: '' }));
                }}
                readOnly={isSupabase}
                placeholder="p.sidorov"
                className={`${errors.login ? inputErrorClass : inputBaseClass} font-mono ${isSupabase ? 'bg-[#F5F6F4]' : ''}`}
              />
            </FormField>

            <FormField id="usr-role" label="Роль" required>
              <select
                id="usr-role"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as UserRole }))}
                className={inputBaseClass}
              >
                {ROLE_LIST.map((r) => (
                  <option key={r} value={r}>
                    {USER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id="usr-pos" label="Должность / описание" required error={errors.position}>
            <input
              id="usr-pos"
              type="text"
              value={form.position}
              onChange={(e) => {
                setForm((p) => ({ ...p, position: e.target.value }));
                setErrors((p) => ({ ...p, position: '' }));
              }}
              placeholder="Инспектор (демо)"
              className={errors.position ? inputErrorClass : inputBaseClass}
            />
          </FormField>

          <FormField id="usr-email" label={isSupabase ? 'E-mail учётной записи' : 'E-mail (вымышленный)'} required error={errors.email}>
            <input
              id="usr-email"
              type="email"
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                setErrors((p) => ({ ...p, email: '' }));
              }}
              readOnly={isSupabase}
              placeholder="p.sidorov.demo@example.local"
              className={`${errors.email ? inputErrorClass : inputBaseClass} ${isSupabase ? 'bg-[#F5F6F4]' : ''}`}
            />
          </FormField>

          <label className="flex items-center gap-2.5 text-sm text-[#1B2420] select-none cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="w-4 h-4 accent-[#1B5E3F] rounded"
            />
            <span>Учётная запись активна</span>
          </label>
        </form>
      </Modal>

      {!isSupabase && <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить демо-пользователя?"
        description={
          deleteTarget
            ? `Подтвердите удаление демонстрационной учётной записи «${deleteTarget.fullName}» (${deleteTarget.login}).`
            : ''
        }
        confirmLabel="Удалить"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />}

      {!isSupabase && <ConfirmDialog
        open={confirmResetOpen}
        title="Заполнить демо-данными заново?"
        description="Текущие изменения в демонстрационном хранилище будут заменены исходным учебным набором (5 населённых пунктов, 16 объектов благоустройства, 6 видов работ, 15 задач и 6 сотрудников)."
        confirmLabel="Восстановить набор"
        tone="primary"
        busy={dataBusy}
        onConfirm={() => void handleResetDemo()}
        onCancel={() => setConfirmResetOpen(false)}
      />}

      {!isSupabase && <ConfirmDialog
        open={confirmClearOpen}
        title="Очистить все демонстрационные данные?"
        description="Будут удалены все записи в разделах «Населённые пункты», «Объекты благоустройства», «Виды работ», «Работы и задачи» и «Сотрудники». Демо-учётные записи пользователей сохранятся."
        warningNote="Вы всегда сможете повторно заполнить систему учебными данными с помощью кнопки «Заполнить демо-данными»."
        confirmLabel="Очистить реестры"
        tone="danger"
        busy={dataBusy}
        onConfirm={() => void handleClearDemo()}
        onCancel={() => setConfirmClearOpen(false)}
      />}
    </div>
  );
};

# Материалы для разделов 3.1, 3.2 и 3.4 отчёта

Проект использует Supabase PostgreSQL и Supabase Auth. Для входа в веб-приложение применяется электронная почта и пароль. Регистрация посетителей через интерфейс сайта отключена: учётные записи создаёт администратор.

## 3.1 Создание пользователей и ролей

В PostgreSQL созданы три групповые роли без возможности самостоятельного входа (NOLOGIN). Они предназначены для распределения полномочий:

~~~sql
CREATE ROLE app_viewer NOLOGIN;
CREATE ROLE app_staff NOLOGIN;
CREATE ROLE app_admin NOLOGIN;
~~~

Роль app_viewer предназначена для чтения данных, app_staff — для просмотра и ведения оперативных записей, app_admin — для полного управления основными справочниками и записями.

Учётные записи веб-приложения создаются в Supabase Dashboard в разделе Authentication → Users. После добавления пользователя срабатывает триггер on_auth_user_created, который вызывает функцию private.create_profile_for_auth_user() и создаёт связанную запись в public.profiles. Новый профиль получает роль viewer и статус is_active = false. До проверки администратором такой пользователь не может работать с данными.

Для учебной проверки можно создать пользователя с тестовым адресом, например admin@mail.ru. В окне создания пользователя следует оставить включённым флажок Auto Confirm User — в этом случае подтверждение по электронной почте не требуется. Такой адрес используется только как логин, поэтому восстановить пароль через письмо на него нельзя.

Первоначальная активация первого администратора выполняется через SQL Editor:

~~~sql
UPDATE public.profiles
SET role = 'admin',
    is_active = true
WHERE id = (
  SELECT id
  FROM auth.users
  WHERE email = 'admin@mail.ru'
);
~~~

После первого входа администратор может назначать роли и включать или отключать остальные профили на странице «Пользователи и роли».

Роли и активность хранятся в таблице profiles. Функция private.current_app_role() возвращает роль только активного пользователя по его auth.uid(). Поэтому изменение роли в браузере не может предоставить дополнительные полномочия.

## 3.2 Создание привилегий

Привилегии выдаются командами GRANT. Например:

~~~sql
GRANT SELECT ON
  public.settlements,
  public.amenity_objects,
  public.work_types,
  public.work_tasks,
  public.employees,
  public.object_inspections,
  public.audit_logs
TO app_viewer;

GRANT INSERT, UPDATE ON
  public.amenity_objects,
  public.work_tasks,
  public.object_inspections
TO app_staff;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.settlements,
  public.amenity_objects,
  public.work_types,
  public.work_tasks,
  public.employees,
  public.object_inspections
TO app_admin;
~~~

Для ограничения доступа к строкам включена Row Level Security (RLS). Политики используют роль из public.profiles и разрешают операции только активным пользователям с соответствующими полномочиями. Анонимной роли anon отозваны права на таблицы и схему public. Следовательно, для чтения и изменения данных требуется войти в систему.

## 3.4 Создание триггеров, функций и процедур

В базе используются следующие функции и триггеры:

- private.set_updated_at() — автоматически устанавливает время последнего изменения записи.
- private.assign_work_task_number() — формирует номер задачи.
- private.check_task_settlement() — проверяет соответствие населённого пункта задачи и объекта.
- private.audit_row_change() — добавляет запись в журнал после изменения основных таблиц.
- private.audit_object_inspection_change() — регистрирует создание, изменение и удаление осмотров.
- private.create_profile_for_auth_user() — создаёт профиль после регистрации пользователя Supabase Auth.
- private.current_app_role() — возвращает роль активного пользователя для проверки прав доступа.

Дополнительно создана хранимая процедура private.refresh_object_inspection_summary(). Она выбирает последний осмотр каждого объекта и синхронизирует с ним поля last_inspection_date и condition в таблице amenity_objects.

Процедура запускается администратором базы данных из SQL Editor:

~~~sql
CALL private.refresh_object_inspection_summary();
~~~

Внутренняя таблица счётчиков номеров задач защищена RLS. Прямые права для ролей anon и authenticated отозваны; к ней обращается внутренняя функция назначения номера задачи.

## Проверка

После внесения изменений выполняются проверка TypeScript, автоматические тесты, production-сборка и запуск серверной части. Доступ к рабочим данным проверяется с учётом роли пользователя и состояния is_active.

# Материалы для разделов 3.1, 3.2 и 3.4 отчёта

Проект использует Supabase PostgreSQL. Внешняя авторизация и пользователи приложения обслуживаются Supabase Auth; права на таблицы дополнительно задаются средствами PostgreSQL.

## 3.1 Создание пользователей и ролей

В PostgreSQL созданы три групповые роли без возможности самостоятельного входа (NOLOGIN). Они предназначены для распределения полномочий:

~~~sql
CREATE ROLE app_viewer NOLOGIN;
CREATE ROLE app_staff NOLOGIN;
CREATE ROLE app_admin NOLOGIN;
~~~

Роль app_viewer предназначена для чтения данных, app_staff — для просмотра и ведения оперативных записей, app_admin — для полного управления основными справочниками и записями.

В Supabase реальные учётные записи пользователей создаются через раздел Authentication. После регистрации срабатывает триггер on_auth_user_created, который вызывает функцию private.create_profile_for_auth_user() и создаёт связанную запись в public.profiles. Новый профиль по умолчанию неактивен (is_active = false), пока администратор не проверит его и не разрешит доступ.

Важно: групповые роли app_viewer, app_staff, app_admin созданы как шаблоны полномочий PostgreSQL и пока не назначены реальным учётным записям Supabase Auth. В опубликованной учебной демонстрации переключение профилей в интерфейсе не является реальной аутентификацией.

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

Для ограничения доступа на уровне строк включена Row Level Security (RLS) и созданы политики для групповых ролей. В публичной демонстрационной конфигурации роли anon разрешено выполнять CRUD-операции над синтетическими учебными записями; журнал изменений доступен только для чтения. Поэтому сайт является учебной демонстрацией и не предназначен для хранения реальных персональных или служебных данных.

## 3.4 Создание триггеров, функций и процедур

В базе используются следующие функции и триггеры:

- private.set_updated_at() — автоматически устанавливает время последнего изменения записи.
- private.assign_work_task_number() — формирует номер задачи.
- private.check_task_settlement() — проверяет соответствие населённого пункта задачи и объекта.
- private.audit_row_change() — добавляет запись в журнал после изменения основных таблиц.
- private.audit_object_inspection_change() — регистрирует создание, изменение и удаление осмотров.
- private.create_profile_for_auth_user() — создаёт профиль после регистрации пользователя Supabase Auth.

Дополнительно создана хранимая процедура private.refresh_object_inspection_summary(). Она выбирает последний осмотр каждого объекта и синхронизирует с ним поля last_inspection_date и condition в таблице amenity_objects.

Процедура запускается администратором базы данных из SQL Editor:

~~~sql
CALL private.refresh_object_inspection_summary();
~~~

Внутренняя таблица счётчиков номеров задач защищена RLS. Прямые права для ролей anon и authenticated отозваны; к ней обращается внутренняя функция назначения номера задачи.

## Проверка

После внесения изменений успешно выполнены проверки TypeScript, автоматические тесты, production-сборка и запуск серверной части. В Supabase проверены наличие восьми таблиц в схеме public, права на новую таблицу осмотров, политики RLS и наличие трёх групповых ролей.

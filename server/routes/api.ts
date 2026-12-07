import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  cleanText,
  createId,
  demoStore,
  isIsoDate,
  isValidCategory,
  isValidCondition,
  isValidPriority,
  isValidRole,
  isValidSettlementType,
  isValidStatus,
} from '../store.ts';
import type { Actor } from '../store.ts';

function readActor(req: Request): Actor {
  const rawName = req.header('X-Demo-Actor-Name');
  const rawRole = req.header('X-Demo-Actor-Role');
  let name = 'Демо-пользователь';
  if (rawName) {
    try {
      name = decodeURIComponent(rawName).trim().slice(0, 120) || name;
    } catch {
      name = rawName.trim().slice(0, 120) || name;
    }
  }
  const role = isValidRole(rawRole) ? rawRole : 'admin';
  return { name, role };
}

function getParamId(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'mulma-blagoustroistvo-is',
      mode:
        process.env.NODE_ENV === 'production'
          ? 'production-health-only'
          : 'demo-in-memory',
      demoApiEnabled:
        process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEMO_API === 'true',
      databaseReadyFor: 'supabase-postgresql',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/snapshot', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot());
  });

  // --- Населённые пункты ---
  router.get('/settlements', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().settlements);
  });

  router.post('/settlements', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 120);
    const type = body.type;
    const postalCode = cleanText(body.postalCode, 10);
    const populationDemo = Number(body.populationDemo);
    const areaKm2 = Number(body.areaKm2);
    const description = cleanText(body.description, 1000);
    const isAdminCenter = Boolean(body.isAdminCenter);

    if (name.length < 2) {
      res.status(400).json({ error: 'Укажите название населённого пункта (от 2 символов).' });
      return;
    }
    if (!isValidSettlementType(type)) {
      res.status(400).json({ error: 'Некорректный тип населённого пункта.' });
      return;
    }
    if (!/^\d{6}$/.test(postalCode)) {
      res.status(400).json({ error: 'Почтовый индекс должен состоять из 6 цифр.' });
      return;
    }
    if (!Number.isFinite(populationDemo) || populationDemo < 0) {
      res.status(400).json({ error: 'Численность не может быть отрицательной.' });
      return;
    }
    if (!Number.isFinite(areaKm2) || areaKm2 <= 0) {
      res.status(400).json({ error: 'Укажите площадь больше 0.' });
      return;
    }

    const db = demoStore.getDataRef();
    if (db.settlements.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: `Населённый пункт «${name}» уже существует.` });
      return;
    }

    if (isAdminCenter) {
      db.settlements.forEach((s) => {
        s.isAdminCenter = false;
      });
    }

    const now = new Date().toISOString();
    const record = {
      id: createId('set'),
      name,
      type,
      isAdminCenter,
      populationDemo: Math.round(populationDemo),
      areaKm2: Number(areaKm2.toFixed(2)),
      postalCode,
      description,
      createdAt: now,
      updatedAt: now,
    };
    db.settlements.push(record);
    demoStore.addAudit(
      'create',
      'settlement',
      record.id,
      record.name,
      `Добавлен населённый пункт «${record.type} ${record.name}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/settlements/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.settlements.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Населённый пункт не найден.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 120);
    const type = body.type;
    const postalCode = cleanText(body.postalCode, 10);
    const populationDemo = Number(body.populationDemo);
    const areaKm2 = Number(body.areaKm2);
    const description = cleanText(body.description, 1000);
    const isAdminCenter = Boolean(body.isAdminCenter);

    if (name.length < 2 || !isValidSettlementType(type) || !/^\d{6}$/.test(postalCode)) {
      res.status(400).json({ error: 'Проверьте обязательные поля населённого пункта.' });
      return;
    }
    if (!Number.isFinite(populationDemo) || populationDemo < 0 || !Number.isFinite(areaKm2) || areaKm2 <= 0) {
      res.status(400).json({ error: 'Некорректные числовые характеристики.' });
      return;
    }

    if (isAdminCenter) {
      db.settlements.forEach((s) => {
        s.isAdminCenter = s.id === id;
      });
    }

    const updated = {
      ...db.settlements[idx],
      name,
      type,
      isAdminCenter,
      populationDemo: Math.round(populationDemo),
      areaKm2: Number(areaKm2.toFixed(2)),
      postalCode,
      description,
      updatedAt: new Date().toISOString(),
    };
    db.settlements[idx] = updated;
    demoStore.addAudit(
      'update',
      'settlement',
      updated.id,
      updated.name,
      `Обновлены сведения о населённом пункте «${updated.name}».`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/settlements/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.settlements.find((s) => s.id === id);
    if (!target) {
      res.status(404).json({ error: 'Населённый пункт не найден.' });
      return;
    }
    if (db.objects.some((o) => o.settlementId === id)) {
      res.status(409).json({ error: 'Невозможно удалить: имеются связанные объекты благоустройства.' });
      return;
    }
    db.settlements = db.settlements.filter((s) => s.id !== id);
    demoStore.addAudit(
      'delete',
      'settlement',
      target.id,
      target.name,
      `Удалён населённый пункт «${target.name}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  // --- Объекты благоустройства ---
  router.get('/objects', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().objects);
  });

  router.post('/objects', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 200);
    const settlementId = cleanText(body.settlementId, 80);
    const address = cleanText(body.address, 250);
    const description = cleanText(body.description, 1500);
    const category = body.category;
    const condition = body.condition;
    const lastInspectionDate = body.lastInspectionDate;

    if (
      !name ||
      !settlementId ||
      !address ||
      !isValidCategory(category) ||
      !isValidCondition(condition) ||
      !isIsoDate(lastInspectionDate)
    ) {
      res.status(400).json({ error: 'Заполните корректно все обязательные поля объекта.' });
      return;
    }

    const db = demoStore.getDataRef();
    if (!db.settlements.some((s) => s.id === settlementId)) {
      res.status(404).json({ error: 'Населённый пункт не найден.' });
      return;
    }

    const now = new Date().toISOString();
    const record = {
      id: createId('obj'),
      name,
      settlementId,
      category,
      description,
      address,
      condition,
      lastInspectionDate,
      createdAt: now,
      updatedAt: now,
    };
    db.objects.unshift(record);
    demoStore.addAudit(
      'create',
      'object',
      record.id,
      record.name,
      `Добавлен объект благоустройства «${record.name}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/objects/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.objects.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Объект не найден.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanText(body.name, 200);
    const settlementId = cleanText(body.settlementId, 80);
    const address = cleanText(body.address, 250);
    const description = cleanText(body.description, 1500);
    const category = body.category;
    const condition = body.condition;
    const lastInspectionDate = body.lastInspectionDate;

    if (
      !name ||
      !settlementId ||
      !address ||
      !isValidCategory(category) ||
      !isValidCondition(condition) ||
      !isIsoDate(lastInspectionDate)
    ) {
      res.status(400).json({ error: 'Заполните корректно все обязательные поля объекта.' });
      return;
    }

    const updated = {
      ...db.objects[idx],
      name,
      settlementId,
      category,
      description,
      address,
      condition,
      lastInspectionDate,
      updatedAt: new Date().toISOString(),
    };
    db.objects[idx] = updated;
    demoStore.addAudit(
      'update',
      'object',
      updated.id,
      updated.name,
      `Обновлена карточка объекта «${updated.name}».`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/objects/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.objects.find((o) => o.id === id);
    if (!target) {
      res.status(404).json({ error: 'Объект не найден.' });
      return;
    }
    if (db.tasks.some((t) => t.objectId === id)) {
      res.status(409).json({ error: 'Невозможно удалить: к объекту привязаны задачи.' });
      return;
    }
    db.objects = db.objects.filter((o) => o.id !== id);
    demoStore.addAudit(
      'delete',
      'object',
      target.id,
      target.name,
      `Удалён объект «${target.name}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  // --- Виды работ ---
  router.get('/work-types', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().workTypes);
  });

  router.post('/work-types', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const code = cleanText(body.code, 16).toUpperCase();
    const name = cleanText(body.name, 120);
    const description = cleanText(body.description, 1000);
    const standardDays = Number(body.standardDays);

    if (!code || !name || !Number.isFinite(standardDays) || standardDays < 1 || standardDays > 365) {
      res.status(400).json({ error: 'Заполните корректно код, название и срок вида работ.' });
      return;
    }
    const db = demoStore.getDataRef();
    const now = new Date().toISOString();
    const record = {
      id: createId('wt'),
      code,
      name,
      description,
      standardDays: Math.round(standardDays),
      createdAt: now,
      updatedAt: now,
    };
    db.workTypes.push(record);
    demoStore.addAudit(
      'create',
      'work_type',
      record.id,
      record.name,
      `Добавлен вид работ «${record.name}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/work-types/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.workTypes.findIndex((w) => w.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Вид работ не найден.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const code = cleanText(body.code, 16).toUpperCase();
    const name = cleanText(body.name, 120);
    const description = cleanText(body.description, 1000);
    const standardDays = Number(body.standardDays);
    if (!code || !name || !Number.isFinite(standardDays) || standardDays < 1 || standardDays > 365) {
      res.status(400).json({ error: 'Некорректные параметры вида работ.' });
      return;
    }
    const updated = {
      ...db.workTypes[idx],
      code,
      name,
      description,
      standardDays: Math.round(standardDays),
      updatedAt: new Date().toISOString(),
    };
    db.workTypes[idx] = updated;
    demoStore.addAudit(
      'update',
      'work_type',
      updated.id,
      updated.name,
      `Обновлён вид работ «${updated.name}».`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/work-types/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.workTypes.find((w) => w.id === id);
    if (!target) {
      res.status(404).json({ error: 'Вид работ не найден.' });
      return;
    }
    if (db.tasks.some((t) => t.workTypeId === id)) {
      res.status(409).json({ error: 'Невозможно удалить: вид работ используется в задачах.' });
      return;
    }
    db.workTypes = db.workTypes.filter((w) => w.id !== id);
    demoStore.addAudit(
      'delete',
      'work_type',
      target.id,
      target.name,
      `Удалён вид работ «${target.name}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  // --- Работы и задачи ---
  router.get('/tasks', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().tasks);
  });

  router.post('/tasks', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = cleanText(body.title, 200);
    const description = cleanText(body.description, 2000);
    const objectId = cleanText(body.objectId, 80);
    const settlementId = cleanText(body.settlementId, 80);
    const workTypeId = cleanText(body.workTypeId, 80);
    const assigneeId = body.assigneeId ? cleanText(body.assigneeId, 80) : null;
    const priority = body.priority;
    const status = body.status;
    const dueDate = body.dueDate;

    if (
      !title ||
      !description ||
      !objectId ||
      !workTypeId ||
      !isValidPriority(priority) ||
      !isValidStatus(status) ||
      !isIsoDate(dueDate)
    ) {
      res.status(400).json({ error: 'Проверьте обязательные поля задачи.' });
      return;
    }

    const db = demoStore.getDataRef();
    const obj = db.objects.find((o) => o.id === objectId);
    if (!obj) {
      res.status(404).json({ error: 'Связанный объект не найден.' });
      return;
    }

    const now = new Date().toISOString();
    const record = {
      id: createId('task'),
      number: demoStore.nextTaskNumber(),
      title,
      description,
      objectId,
      settlementId: settlementId || obj.settlementId,
      workTypeId,
      assigneeId,
      priority,
      createdAt: now,
      dueDate,
      status,
      updatedAt: now,
    };
    db.tasks.unshift(record);
    demoStore.addAudit(
      'create',
      'task',
      record.id,
      record.number,
      `Создана задача «${record.title}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/tasks/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Задача не найдена.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = cleanText(body.title, 200);
    const description = cleanText(body.description, 2000);
    const objectId = cleanText(body.objectId, 80);
    const settlementId = cleanText(body.settlementId, 80);
    const workTypeId = cleanText(body.workTypeId, 80);
    const assigneeId = body.assigneeId ? cleanText(body.assigneeId, 80) : null;
    const priority = body.priority;
    const status = body.status;
    const dueDate = body.dueDate;

    if (
      !title ||
      !description ||
      !objectId ||
      !settlementId ||
      !workTypeId ||
      !isValidPriority(priority) ||
      !isValidStatus(status) ||
      !isIsoDate(dueDate)
    ) {
      res.status(400).json({ error: 'Проверьте обязательные поля задачи.' });
      return;
    }

    const prev = db.tasks[idx];
    const updated = {
      ...prev,
      title,
      description,
      objectId,
      settlementId,
      workTypeId,
      assigneeId,
      priority,
      dueDate,
      status,
      updatedAt: new Date().toISOString(),
    };
    db.tasks[idx] = updated;
    const actor = readActor(req);
    demoStore.addAudit(
      'update',
      'task',
      updated.id,
      updated.number,
      `Обновлена задача ${updated.number} «${updated.title}».`,
      actor
    );
    if (prev.status !== updated.status) {
      demoStore.addAudit(
        'status_change',
        'task',
        updated.id,
        updated.number,
        `Статус задачи ${updated.number}: ${demoStore.statusLabel(prev.status)} → ${demoStore.statusLabel(updated.status)}.`,
        actor
      );
    }
    res.json(updated);
  });

  router.patch('/tasks/:id/status', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Задача не найдена.' });
      return;
    }
    const status = (req.body as Record<string, unknown> | undefined)?.status;
    if (!isValidStatus(status)) {
      res.status(400).json({ error: 'Некорректный статус задачи.' });
      return;
    }
    const prev = db.tasks[idx];
    const updated = { ...prev, status, updatedAt: new Date().toISOString() };
    db.tasks[idx] = updated;
    demoStore.addAudit(
      'status_change',
      'task',
      updated.id,
      updated.number,
      `Статус задачи ${updated.number}: ${demoStore.statusLabel(prev.status)} → ${demoStore.statusLabel(status)}.`,
      readActor(req)
    );
    res.json(updated);
  });

  router.patch('/tasks/:id/assignee', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Задача не найдена.' });
      return;
    }
    const raw = (req.body as Record<string, unknown> | undefined)?.assigneeId;
    const assigneeId = raw ? cleanText(raw, 80) : null;
    const prev = db.tasks[idx];
    const updated = { ...prev, assigneeId, updatedAt: new Date().toISOString() };
    db.tasks[idx] = updated;
    const nextName =
      db.employees.find((e) => e.id === assigneeId)?.fullName ?? 'Не назначен';
    demoStore.addAudit(
      'assignee_change',
      'task',
      updated.id,
      updated.number,
      `Ответственный по задаче ${updated.number}: ${nextName}.`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/tasks/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.tasks.find((t) => t.id === id);
    if (!target) {
      res.status(404).json({ error: 'Задача не найдена.' });
      return;
    }
    db.tasks = db.tasks.filter((t) => t.id !== id);
    demoStore.addAudit(
      'delete',
      'task',
      target.id,
      target.number,
      `Удалена задача ${target.number} «${target.title}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  // --- Сотрудники ---
  router.get('/employees', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().employees);
  });

  router.post('/employees', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = cleanText(body.fullName, 160);
    const position = cleanText(body.position, 160);
    const phone = cleanText(body.phone, 40);
    const email = cleanText(body.email, 120).toLowerCase();
    const notes = cleanText(body.notes, 1000);
    const isActive = Boolean(body.isActive);

    if (fullName.length < 4 || !position || !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Проверьте обязательные поля сотрудника.' });
      return;
    }
    const db = demoStore.getDataRef();
    const now = new Date().toISOString();
    const record = {
      id: createId('emp'),
      fullName,
      position,
      phone,
      email,
      isActive,
      notes,
      createdAt: now,
      updatedAt: now,
    };
    db.employees.push(record);
    demoStore.addAudit(
      'create',
      'employee',
      record.id,
      record.fullName,
      `Добавлен сотрудник «${record.fullName}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/employees/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.employees.findIndex((e) => e.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Сотрудник не найден.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = cleanText(body.fullName, 160);
    const position = cleanText(body.position, 160);
    const phone = cleanText(body.phone, 40);
    const email = cleanText(body.email, 120).toLowerCase();
    const notes = cleanText(body.notes, 1000);
    const isActive = Boolean(body.isActive);
    if (fullName.length < 4 || !position || !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Проверьте обязательные поля сотрудника.' });
      return;
    }
    const updated = {
      ...db.employees[idx],
      fullName,
      position,
      phone,
      email,
      isActive,
      notes,
      updatedAt: new Date().toISOString(),
    };
    db.employees[idx] = updated;
    demoStore.addAudit(
      'update',
      'employee',
      updated.id,
      updated.fullName,
      `Обновлены данные сотрудника «${updated.fullName}».`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/employees/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.employees.find((e) => e.id === id);
    if (!target) {
      res.status(404).json({ error: 'Сотрудник не найден.' });
      return;
    }
    db.tasks.forEach((t) => {
      if (t.assigneeId === id) t.assigneeId = null;
    });
    db.employees = db.employees.filter((e) => e.id !== id);
    demoStore.addAudit(
      'delete',
      'employee',
      target.id,
      target.fullName,
      `Удалён сотрудник «${target.fullName}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  // --- Пользователи (демо) ---
  router.get('/users', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().users);
  });

  router.post('/users', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = cleanText(body.fullName, 160);
    const login = cleanText(body.login, 32).toLowerCase();
    const position = cleanText(body.position, 160);
    const email = cleanText(body.email, 120).toLowerCase();
    const role = body.role;
    const isActive = Boolean(body.isActive);

    if (
      !fullName ||
      !/^[a-z0-9._-]{3,32}$/.test(login) ||
      !position ||
      !isValidRole(role) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      res.status(400).json({ error: 'Проверьте обязательные поля демо-пользователя.' });
      return;
    }
    const db = demoStore.getDataRef();
    if (db.users.some((u) => u.login === login)) {
      res.status(409).json({ error: 'Логин уже занят.' });
      return;
    }
    const record = {
      id: createId('usr'),
      fullName,
      login,
      role,
      position,
      email,
      isActive,
      lastDemoLoginAt: new Date().toISOString(),
    };
    db.users.push(record);
    demoStore.addAudit(
      'create',
      'user',
      record.id,
      record.login,
      `Создан демо-пользователь «${record.fullName}».`,
      readActor(req)
    );
    res.status(201).json(record);
  });

  router.put('/users/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Пользователь не найден.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = cleanText(body.fullName, 160);
    const login = cleanText(body.login, 32).toLowerCase();
    const position = cleanText(body.position, 160);
    const email = cleanText(body.email, 120).toLowerCase();
    const role = body.role;
    const isActive = Boolean(body.isActive);
    if (
      !fullName ||
      !/^[a-z0-9._-]{3,32}$/.test(login) ||
      !position ||
      !isValidRole(role) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      res.status(400).json({ error: 'Проверьте обязательные поля пользователя.' });
      return;
    }
    const updated = {
      ...db.users[idx],
      fullName,
      login,
      role,
      position,
      email,
      isActive,
    };
    db.users[idx] = updated;
    demoStore.addAudit(
      'update',
      'user',
      updated.id,
      updated.login,
      `Обновлён демо-пользователь «${updated.fullName}».`,
      readActor(req)
    );
    res.json(updated);
  });

  router.delete('/users/:id', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const target = db.users.find((u) => u.id === id);
    if (!target) {
      res.status(404).json({ error: 'Пользователь не найден.' });
      return;
    }
    const remainingAdmins = db.users.filter(
      (u) => u.id !== id && u.role === 'admin' && u.isActive
    ).length;
    if (remainingAdmins === 0) {
      res.status(409).json({ error: 'Должен оставаться хотя бы один активный администратор.' });
      return;
    }
    db.users = db.users.filter((u) => u.id !== id);
    demoStore.addAudit(
      'delete',
      'user',
      target.id,
      target.login,
      `Удалён демо-пользователь «${target.fullName}».`,
      readActor(req)
    );
    res.status(204).end();
  });

  router.post('/users/:id/demo-login', (req: Request, res: Response) => {
    const id = getParamId(req);
    const db = demoStore.getDataRef();
    const user = db.users.find((u) => u.id === id);
    if (!user) {
      res.status(404).json({ error: 'Пользователь не найден.' });
      return;
    }
    user.lastDemoLoginAt = new Date().toISOString();
    res.json(user);
  });

  // --- Журнал и управление демо-данными ---
  router.get('/audit-logs', (_req: Request, res: Response) => {
    res.json(demoStore.getSnapshot().auditLogs);
  });

  router.post('/demo/reset', (req: Request, res: Response) => {
    res.json(demoStore.reset(readActor(req)));
  });

  router.post('/demo/clear', (req: Request, res: Response) => {
    res.json(demoStore.clear(readActor(req)));
  });

  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Маршрут REST API не найден.' });
  });

  return router;
}

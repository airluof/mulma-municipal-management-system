export type SettlementType = 'село' | 'деревня' | 'посёлок';

export interface Settlement {
  id: string;
  name: string;
  type: SettlementType;
  isAdminCenter: boolean;
  populationDemo: number;
  areaKm2: number;
  postalCode: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type SettlementInput = Omit<Settlement, 'id' | 'createdAt' | 'updatedAt'>;

export enum ObjectCategory {
  Roads = 'roads',
  Lighting = 'lighting',
  PublicSpaces = 'public_spaces',
  Greenery = 'greenery',
  Cemeteries = 'cemeteries',
  Other = 'other',
}

export enum ObjectCondition {
  Good = 'good',
  Satisfactory = 'satisfactory',
  NeedsRepair = 'needs_repair',
  Critical = 'critical',
}

export interface AmenityObject {
  id: string;
  name: string;
  settlementId: string;
  category: ObjectCategory;
  description: string;
  address: string;
  condition: ObjectCondition;
  lastInspectionDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export type AmenityObjectInput = Omit<AmenityObject, 'id' | 'createdAt' | 'updatedAt'>;

export interface WorkType {
  id: string;
  code: string;
  name: string;
  description: string;
  standardDays: number;
  createdAt: string;
  updatedAt: string;
}

export type WorkTypeInput = Omit<WorkType, 'id' | 'createdAt' | 'updatedAt'>;

export enum TaskStatus {
  New = 'new',
  InProgress = 'in_progress',
  InReview = 'in_review',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum TaskPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export interface WorkTask {
  id: string;
  number: string; // e.g. ЗД-2026-001
  title: string;
  description: string;
  objectId: string;
  settlementId: string;
  workTypeId: string;
  assigneeId: string | null;
  priority: TaskPriority;
  createdAt: string; // ISO string
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  updatedAt: string;
}

export type WorkTaskInput = Omit<WorkTask, 'id' | 'number' | 'createdAt' | 'updatedAt'>;

export interface Employee {
  id: string;
  fullName: string;
  position: string;
  phone: string;
  email: string;
  isActive: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type EmployeeInput = Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>;

export enum AuditActionType {
  Create = 'create',
  Update = 'update',
  Delete = 'delete',
  StatusChange = 'status_change',
  AssigneeChange = 'assignee_change',
  System = 'system',
}

export type AuditEntityType =
  | 'settlement'
  | 'object'
  | 'work_type'
  | 'task'
  | 'employee'
  | 'inspection'
  | 'user'
  | 'system';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO string
  actionType: AuditActionType;
  entityType: AuditEntityType;
  entityId: string | null;
  entityTitle: string;
  description: string;
  actorName: string;
  actorRole: UserRole;
}

export enum UserRole {
  Admin = 'admin',
  Staff = 'staff',
  Viewer = 'viewer',
}

export interface DemoUser {
  id: string;
  fullName: string;
  login: string;
  role: UserRole;
  position: string;
  email: string;
  isActive: boolean;
  lastDemoLoginAt: string;
}

export type DemoUserInput = Omit<DemoUser, 'id' | 'lastDemoLoginAt'>;

export interface DatabaseSnapshot {
  settlements: Settlement[];
  objects: AmenityObject[];
  workTypes: WorkType[];
  tasks: WorkTask[];
  employees: Employee[];
  auditLogs: AuditLogEntry[];
  users: DemoUser[];
  version: number;
}

export interface SettlementStatsRow {
  settlementId: string;
  settlementName: string;
  settlementType: SettlementType;
  isAdminCenter: boolean;
  objectsCount: number;
  objectsNeedingAttention: number;
  totalTasks: number;
  newTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  overdueTasks: number;
}

export interface CategoryBreakdownRow {
  category: ObjectCategory;
  count: number;
  sharePercent: number;
  needsAttentionCount: number;
}

export interface DashboardStats {
  totalObjects: number;
  objectsNeedingAttention: number;
  totalTasks: number;
  newTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  activeProcessTasks: number; // in_progress + in_review
  completedTasks: number;
  cancelledTasks: number;
  overdueTasks: number;
  completionRate: number;
  activeEmployees: number;
  totalSettlements: number;
  bySettlement: SettlementStatsRow[];
  byCategory: CategoryBreakdownRow[];
}

export type NavigationSection =
  | 'dashboard'
  | 'settlements'
  | 'objects'
  | 'work-types'
  | 'tasks'
  | 'employees'
  | 'inspections'
  | 'audit-log'
  | 'users';

export interface RolePermissions {
  canCreateOperational: boolean; // objects, tasks
  canEditOperational: boolean;
  canDeleteOperational: boolean;
  canManageDirectories: boolean; // settlements, work types, employees
  canDeleteDirectories: boolean;
  canChangeTaskStatus: boolean;
  canAssignTasks: boolean;
  canManageUsers: boolean;
  canResetDemoData: boolean;
}

export interface ValidationErrors {
  [field: string]: string;
}

export type TaskSortField = 'number' | 'title' | 'dueDate' | 'priority' | 'status' | 'createdAt';
export type SortDirection = 'asc' | 'desc';

export interface TaskFilterState {
  search: string;
  status: TaskStatus | 'all';
  settlementId: string;
  workTypeId: string;
  priority: TaskPriority | 'all';
  assigneeId: string;
  sortField: TaskSortField;
  sortDirection: SortDirection;
}

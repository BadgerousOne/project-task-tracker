// ============================================================================
// Core data types for Task Tracker
// ----------------------------------------------------------------------------
// Every persisted project file carries a `schemaVersion`. When the shape of
// the data changes in a future release, add a migration in `migrations.ts`
// that transforms `schemaVersion: N` into `schemaVersion: N+1`. The storage
// layer runs all needed migrations on load, so old project files are
// seamlessly upgraded without manual intervention.
// ============================================================================

export const CURRENT_SCHEMA_VERSION = 1;

export type Priority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  title: string;
  description: string;
  /** ID of the column this task belongs to (see Project.columns). */
  columnId: string;
  priority: Priority;
  /** Free-form labels (tags), used for filtering. */
  labels: string[];
  /** Optional assignee name — single-user app but useful for notes. */
  assignee?: string;
  /** ISO 8601 datetime string. */
  createdAt: string;
  /** ISO 8601 datetime string. */
  updatedAt: string;
  /** Optional ISO 8601 due date. */
  dueDate?: string;
  /** Ordering within a column; lower = higher in the list. */
  order: number;
}

export interface Column {
  id: string;
  name: string;
  /** Optional cap on tasks (Jira-style WIP limit). 0 or undefined = no limit. */
  wipLimit?: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  /** ISO 8601 datetime string. */
  createdAt: string;
  /** ISO 8601 datetime string. */
  updatedAt: string;
  columns: Column[];
  tasks: Task[];
  /** Schema version for this file. Used by the migration system. */
  schemaVersion: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  taskCount: number;
}

// ----------------------------------------------------------------------------
// Default columns for a new project (mirrors Jira's classic board).
// ----------------------------------------------------------------------------
export const DEFAULT_COLUMNS: Column[] = [
  { id: "backlog", name: "Backlog" },
  { id: "todo", name: "To Do" },
  { id: "in_progress", name: "In Progress" },
  { id: "review", name: "Review" },
  { id: "done", name: "Done" },
];

// ----------------------------------------------------------------------------
// Sort/filter types used by the UI.
// ----------------------------------------------------------------------------
export type SortKey = "order" | "priority" | "createdAt" | "updatedAt" | "dueDate" | "title";

export interface TaskFilter {
  search?: string;
  priorities?: Priority[];
  labels?: string[];
  assignee?: string;
}

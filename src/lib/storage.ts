// ============================================================================
// File-based storage
// ----------------------------------------------------------------------------
// Each project lives in its own JSON file at `data/projects/<id>.json`.
// This design choice is deliberate:
//
//   1. Migration = copy the file. You can move a project between installs,
//      send it to a teammate, or back it up to Dropbox without any special
//      export step. (There's also an explicit import/export UI.)
//   2. Git-friendly. Because each project is its own file, diffs in git are
//      readable and merge conflicts are localized. You can track your
//      projects in source control alongside the code if you want.
//   3. No database setup. Works anywhere Node runs.
// ============================================================================

import { promises as fs } from "fs";
import path from "path";
import { nanoid } from "nanoid";
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_COLUMNS,
  Project,
  ProjectSummary,
  Task,
} from "./types";
import { migrateProject } from "./migrations";

const DATA_DIR = path.join(process.cwd(), "data", "projects");

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function projectPath(id: string): string {
  // Guard against path traversal — id must be alphanumeric/underscore/hyphen.
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error(`Invalid project id: ${id}`);
  }
  return path.join(DATA_DIR, `${id}.json`);
}

function now(): string {
  return new Date().toISOString();
}

// ----------------------------------------------------------------------------
// Project CRUD
// ----------------------------------------------------------------------------

export async function listProjects(): Promise<ProjectSummary[]> {
  await ensureDataDir();
  const files = await fs.readdir(DATA_DIR);
  const summaries: ProjectSummary[] = [];
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    try {
      const raw = await fs.readFile(path.join(DATA_DIR, file), "utf8");
      const project = migrateProject(JSON.parse(raw)) as Project;
      summaries.push({
        id: project.id,
        name: project.name,
        description: project.description,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        taskCount: project.tasks.length,
      });
    } catch (err) {
      console.warn(`Skipping unreadable project file ${file}:`, err);
    }
  }
  // Most-recently-updated first
  summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return summaries;
}

export async function getProject(id: string): Promise<Project | null> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(projectPath(id), "utf8");
    const migrated = migrateProject(JSON.parse(raw)) as Project;

    // If migration changed the schema version, persist the upgrade so we
    // don't re-run migrations every load.
    const original = JSON.parse(raw);
    if (original.schemaVersion !== migrated.schemaVersion) {
      await saveProject(migrated);
    }

    return migrated;
  } catch (err: any) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

export async function saveProject(project: Project): Promise<void> {
  await ensureDataDir();
  const toWrite: Project = {
    ...project,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: now(),
  };
  await fs.writeFile(
    projectPath(project.id),
    JSON.stringify(toWrite, null, 2),
    "utf8"
  );
}

export async function createProject(
  name: string,
  description: string = ""
): Promise<Project> {
  const timestamp = now();
  const project: Project = {
    id: nanoid(10),
    name: name.trim() || "Untitled Project",
    description,
    createdAt: timestamp,
    updatedAt: timestamp,
    columns: DEFAULT_COLUMNS.map((c) => ({ ...c })),
    tasks: [],
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  await saveProject(project);
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  await ensureDataDir();
  try {
    await fs.unlink(projectPath(id));
  } catch (err: any) {
    if (err.code !== "ENOENT") throw err;
  }
}

// ----------------------------------------------------------------------------
// Task CRUD (operate on a given project)
// ----------------------------------------------------------------------------

export async function addTask(
  projectId: string,
  input: Partial<Task> & { title: string }
): Promise<Task> {
  const project = await getProject(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);

  const columnId = input.columnId || project.columns[0]?.id || "todo";
  // Place new tasks at the bottom of their column.
  const maxOrder = project.tasks
    .filter((t) => t.columnId === columnId)
    .reduce((m, t) => Math.max(m, t.order), -1);

  const task: Task = {
    id: nanoid(10),
    title: input.title.trim(),
    description: input.description || "",
    columnId,
    priority: input.priority || "medium",
    labels: input.labels || [],
    assignee: input.assignee,
    dueDate: input.dueDate,
    createdAt: now(),
    updatedAt: now(),
    order: maxOrder + 1,
  };

  project.tasks.push(task);
  await saveProject(project);
  return task;
}

export async function updateTask(
  projectId: string,
  taskId: string,
  patch: Partial<Task>
): Promise<Task> {
  const project = await getProject(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);

  const idx = project.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) throw new Error(`Task ${taskId} not found`);

  const updated: Task = {
    ...project.tasks[idx],
    ...patch,
    id: project.tasks[idx].id, // never allow id changes
    createdAt: project.tasks[idx].createdAt, // or createdAt
    updatedAt: now(),
  };
  project.tasks[idx] = updated;
  await saveProject(project);
  return updated;
}

export async function deleteTask(
  projectId: string,
  taskId: string
): Promise<void> {
  const project = await getProject(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);
  project.tasks = project.tasks.filter((t) => t.id !== taskId);
  await saveProject(project);
}

/**
 * Reorder tasks after a drag-and-drop operation.
 * `orderedIds` is the full list of task IDs in the target column, in order.
 */
export async function reorderColumn(
  projectId: string,
  columnId: string,
  orderedIds: string[]
): Promise<void> {
  const project = await getProject(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);

  const byId = new Map(project.tasks.map((t) => [t.id, t]));
  orderedIds.forEach((taskId, index) => {
    const t = byId.get(taskId);
    if (t) {
      t.columnId = columnId;
      t.order = index;
      t.updatedAt = now();
    }
  });

  await saveProject(project);
}

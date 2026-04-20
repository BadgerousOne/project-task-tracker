"use client";

import { useMemo, useState } from "react";
import { Priority, Project, SortKey, Task, TaskFilter } from "@/lib/types";
import TaskCard from "./TaskCard";
import TaskDialog from "./TaskDialog";

interface Props {
  project: Project;
  onChange: (project: Project) => void;
}

const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export default function KanbanBoard({ project, onChange }: Props) {
  const [filter, setFilter] = useState<TaskFilter>({});
  const [sortKey, setSortKey] = useState<SortKey>("order");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTaskColumn, setNewTaskColumn] = useState<string | undefined>();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // Derived views of the task list, with filters + sort applied.
  // -------------------------------------------------------------------------
  const allLabels = useMemo(() => {
    const set = new Set<string>();
    project.tasks.forEach((t) => t.labels.forEach((l) => set.add(l)));
    return Array.from(set).sort();
  }, [project.tasks]);

  const filteredTasks = useMemo(() => {
    let list = project.tasks;
    if (filter.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(s) ||
          t.description.toLowerCase().includes(s)
      );
    }
    if (filter.priorities?.length) {
      list = list.filter((t) => filter.priorities!.includes(t.priority));
    }
    if (filter.labels?.length) {
      list = list.filter((t) => filter.labels!.some((l) => t.labels.includes(l)));
    }
    if (filter.assignee) {
      const a = filter.assignee.toLowerCase();
      list = list.filter((t) => t.assignee?.toLowerCase().includes(a));
    }
    return list;
  }, [project.tasks, filter]);

  const sortTasks = (tasks: Task[]): Task[] => {
    if (sortKey === "order") return [...tasks].sort((a, b) => a.order - b.order);
    return [...tasks].sort((a, b) => {
      switch (sortKey) {
        case "priority":
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        case "createdAt":
          return b.createdAt.localeCompare(a.createdAt);
        case "updatedAt":
          return b.updatedAt.localeCompare(a.updatedAt);
        case "dueDate":
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        case "title":
          return a.title.localeCompare(b.title);
      }
    });
  };

  // -------------------------------------------------------------------------
  // Mutations — each updates the local state optimistically, then persists.
  // -------------------------------------------------------------------------

  async function saveTask(data: Partial<Task> & { title: string }) {
    if (editingTask) {
      const res = await fetch(
        `/api/projects/${project.id}/tasks/${editingTask.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
      if (!res.ok) throw new Error("Save failed");
      const updated: Task = await res.json();
      onChange({
        ...project,
        tasks: project.tasks.map((t) => (t.id === updated.id ? updated : t)),
      });
    } else {
      const res = await fetch(`/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Create failed");
      const created: Task = await res.json();
      onChange({ ...project, tasks: [...project.tasks, created] });
    }
    setDialogOpen(false);
    setEditingTask(null);
    setNewTaskColumn(undefined);
  }

  async function deleteTask() {
    if (!editingTask) return;
    const res = await fetch(
      `/api/projects/${project.id}/tasks/${editingTask.id}`,
      { method: "DELETE" }
    );
    if (!res.ok) throw new Error("Delete failed");
    onChange({
      ...project,
      tasks: project.tasks.filter((t) => t.id !== editingTask.id),
    });
    setDialogOpen(false);
    setEditingTask(null);
  }

  async function persistReorder(columnId: string, orderedIds: string[]) {
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op: "reorder", columnId, orderedIds }),
    });
    if (res.ok) {
      const updated: Project = await res.json();
      onChange(updated);
    }
  }

  // -------------------------------------------------------------------------
  // Drag-and-drop (native HTML5). Works well for a single-user kanban.
  // -------------------------------------------------------------------------

  function handleDragStart(taskId: string) {
    setDraggingId(taskId);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverCol(null);
  }

  function handleDrop(targetColumnId: string, targetIndex: number | null) {
    if (!draggingId) return;
    const dragged = project.tasks.find((t) => t.id === draggingId);
    if (!dragged) return;

    // Build the new ordering: remove dragged from its current column, then
    // insert into the target at targetIndex (or append if null).
    const sourceCol = dragged.columnId;
    const targetTasks = sortTasks(
      project.tasks.filter((t) => t.columnId === targetColumnId && t.id !== draggingId)
    );
    const insertAt = targetIndex === null ? targetTasks.length : targetIndex;
    targetTasks.splice(insertAt, 0, dragged);
    const targetIds = targetTasks.map((t) => t.id);

    // Persist the target column.
    persistReorder(targetColumnId, targetIds);

    // If we moved between columns, also persist the new order of the source
    // column so its `order` values stay contiguous.
    if (sourceCol !== targetColumnId) {
      const sourceIds = sortTasks(
        project.tasks.filter(
          (t) => t.columnId === sourceCol && t.id !== draggingId
        )
      ).map((t) => t.id);
      persistReorder(sourceCol, sourceIds);
    }

    setDraggingId(null);
    setDragOverCol(null);
  }

  function togglePriorityFilter(p: Priority) {
    const set = new Set(filter.priorities || []);
    if (set.has(p)) set.delete(p);
    else set.add(p);
    setFilter({ ...filter, priorities: set.size ? Array.from(set) : undefined });
  }

  function toggleLabelFilter(label: string) {
    const set = new Set(filter.labels || []);
    if (set.has(label)) set.delete(label);
    else set.add(label);
    setFilter({ ...filter, labels: set.size ? Array.from(set) : undefined });
  }

  const activeFilterCount =
    (filter.search ? 1 : 0) +
    (filter.priorities?.length || 0) +
    (filter.labels?.length || 0) +
    (filter.assignee ? 1 : 0);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col h-full">
      {/* Filter / sort bar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-border bg-bg">
        <input
          className="input !py-1 !w-60"
          placeholder="Search tasks..."
          value={filter.search || ""}
          onChange={(e) =>
            setFilter({ ...filter, search: e.target.value || undefined })
          }
        />

        <div className="flex items-center gap-1 flex-wrap">
          {(["low", "medium", "high", "urgent"] as Priority[]).map((p) => {
            const active = filter.priorities?.includes(p);
            return (
              <button
                key={p}
                onClick={() => togglePriorityFilter(p)}
                className={`px-2 py-1 rounded text-xs border transition-colors ${
                  active
                    ? "bg-accent/20 border-accent text-text"
                    : "bg-bg-elev border-border text-text-muted hover:text-text"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {allLabels.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap">
            {allLabels.map((label) => {
              const active = filter.labels?.includes(label);
              return (
                <button
                  key={label}
                  onClick={() => toggleLabelFilter(label)}
                  className={`px-2 py-1 rounded-full text-xs border transition-colors ${
                    active
                      ? "bg-accent/20 border-accent text-text"
                      : "bg-bg-elev border-border text-text-muted hover:text-text"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-1 ml-auto">
          <label className="text-xs text-text-muted">Sort:</label>
          <select
            className="input !py-1 !w-auto"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
          >
            <option value="order">Manual</option>
            <option value="priority">Priority</option>
            <option value="dueDate">Due date</option>
            <option value="createdAt">Created</option>
            <option value="updatedAt">Updated</option>
            <option value="title">Title</option>
          </select>

          {activeFilterCount > 0 && (
            <button className="btn-ghost" onClick={() => setFilter({})}>
              Clear ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* Columns */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-3 p-4 h-full min-w-max">
          {project.columns.map((col) => {
            const colTasks = sortTasks(
              filteredTasks.filter((t) => t.columnId === col.id)
            );
            const isDragOver = dragOverCol === col.id;
            const overLimit = col.wipLimit && colTasks.length > col.wipLimit;

            return (
              <div
                key={col.id}
                className={`w-72 shrink-0 flex flex-col rounded-lg border transition-colors ${
                  isDragOver
                    ? "border-accent/60 bg-accent/5"
                    : "border-border bg-bg-elev/40"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={(e) => {
                  // Only clear if we're actually leaving the column (not entering a child).
                  if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                  setDragOverCol((c) => (c === col.id ? null : c));
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(col.id, null);
                }}
              >
                <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium">{col.name}</h3>
                    <span
                      className={`text-xs ${
                        overLimit ? "text-red-400" : "text-text-dim"
                      }`}
                    >
                      {colTasks.length}
                      {col.wipLimit ? ` / ${col.wipLimit}` : ""}
                    </span>
                  </div>
                  <button
                    className="text-text-dim hover:text-text"
                    title="Add task to this column"
                    onClick={() => {
                      setEditingTask(null);
                      setNewTaskColumn(col.id);
                      setDialogOpen(true);
                    }}
                  >
                    +
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {colTasks.length === 0 ? (
                    <p className="text-xs text-text-dim text-center py-8">
                      Drop tasks here or click + to add one
                    </p>
                  ) : (
                    colTasks.map((task, idx) => (
                      <div
                        key={task.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDrop(col.id, idx);
                        }}
                      >
                        <TaskCard
                          task={task}
                          isDragging={draggingId === task.id}
                          onClick={() => {
                            setEditingTask(task);
                            setDialogOpen(true);
                          }}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            handleDragStart(task.id);
                          }}
                          onDragEnd={handleDragEnd}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <TaskDialog
        open={dialogOpen}
        task={editingTask}
        columns={project.columns}
        defaultColumnId={newTaskColumn}
        onClose={() => {
          setDialogOpen(false);
          setEditingTask(null);
          setNewTaskColumn(undefined);
        }}
        onSave={saveTask}
        onDelete={editingTask ? deleteTask : undefined}
      />
    </div>
  );
}

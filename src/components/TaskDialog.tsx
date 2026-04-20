"use client";

import { useEffect, useState } from "react";
import { Column, Priority, Task } from "@/lib/types";

interface Props {
  open: boolean;
  task: Task | null; // null means "create new"
  columns: Column[];
  defaultColumnId?: string;
  onClose: () => void;
  onSave: (data: Partial<Task> & { title: string }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export default function TaskDialog({
  open,
  task,
  columns,
  defaultColumnId,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [columnId, setColumnId] = useState<string>("");
  const [labelsText, setLabelsText] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setPriority(task.priority);
      setColumnId(task.columnId);
      setLabelsText(task.labels.join(", "));
      setAssignee(task.assignee || "");
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setColumnId(defaultColumnId || columns[0]?.id || "");
      setLabelsText("");
      setAssignee("");
      setDueDate("");
    }
    setError(null);
  }, [open, task, defaultColumnId, columns]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: title.trim(),
        description,
        priority,
        columnId,
        labels: labelsText
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        assignee: assignee.trim() || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      });
    } catch (err: any) {
      setError(err.message || "Failed to save task");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    if (!confirm("Delete this task? This cannot be undone.")) return;
    setSaving(true);
    try {
      await onDelete();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-lg border border-border bg-bg-elev p-5 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <h2 className="text-lg font-semibold mb-4">
          {task ? "Edit task" : "New task"}
        </h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-text-muted mb-1">Title</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-xs text-text-muted mb-1">Description</label>
            <textarea
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, acceptance criteria, links..."
              rows={4}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-text-muted mb-1">Column</label>
              <select
                className="input"
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1">Priority</label>
              <select
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-text-muted mb-1">
              Labels <span className="text-text-dim">(comma-separated)</span>
            </label>
            <input
              className="input"
              value={labelsText}
              onChange={(e) => setLabelsText(e.target.value)}
              placeholder="frontend, bug, quick-win"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-text-muted mb-1">Assignee</label>
              <input
                className="input"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1">Due date</label>
              <input
                type="date"
                className="input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-5 flex items-center justify-between gap-2">
          <div>
            {task && onDelete && (
              <button
                type="button"
                className="btn !text-red-400 hover:!bg-red-500/10 hover:!border-red-500/40"
                onClick={handleDelete}
                disabled={saving}
              >
                Delete
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving || !title.trim()}>
              {saving ? "Saving..." : task ? "Save changes" : "Create task"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

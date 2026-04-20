"use client";

import { Priority, Task } from "@/lib/types";

const PRIORITY_STYLES: Record<Priority, string> = {
  low: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  medium: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  high: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  urgent: "bg-red-500/20 text-red-300 border-red-500/30",
};

interface Props {
  task: Task;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  isDragging: boolean;
}

export default function TaskCard({ task, onClick, onDragStart, onDragEnd, isDragging }: Props) {
  const dueSoon =
    task.dueDate && new Date(task.dueDate).getTime() - Date.now() < 1000 * 60 * 60 * 24 * 3;
  const overdue = task.dueDate && new Date(task.dueDate).getTime() < Date.now();

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className={`card cursor-pointer select-none ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-sm leading-snug flex-1">{task.title}</p>
        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${PRIORITY_STYLES[task.priority]}`}
        >
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="mt-1.5 text-xs text-text-muted line-clamp-2">
          {task.description}
        </p>
      )}

      {(task.labels.length > 0 || task.dueDate || task.assignee) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {task.labels.map((label) => (
            <span key={label} className="chip">
              {label}
            </span>
          ))}
          {task.dueDate && (
            <span
              className={`chip ${
                overdue
                  ? "!border-red-500/40 !text-red-300"
                  : dueSoon
                  ? "!border-amber-500/40 !text-amber-300"
                  : ""
              }`}
              title={`Due ${new Date(task.dueDate).toLocaleDateString()}`}
            >
              📅 {new Date(task.dueDate).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
          {task.assignee && <span className="chip">@{task.assignee}</span>}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ProjectSummary } from "@/lib/types";
import NewProjectDialog from "./NewProjectDialog";

export default function ProjectList() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function load() {
    const res = await fetch("/api/projects");
    const data = await res.json();
    setProjects(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete project "${name}"? This cannot be undone.`)) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    load();
  }

  async function handleImport(file: File) {
    setImportError(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      let res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 409) {
        const body = await res.json();
        const asCopy = confirm(
          `${body.error}\n\nImport as a duplicate with a new id instead?`
        );
        if (asCopy) {
          res = await fetch("/api/import?mode=duplicate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        } else {
          return;
        }
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Import failed (${res.status})`);
      }
      await load();
    } catch (err: any) {
      setImportError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Task Tracker</h1>
          <p className="mt-1 text-text-muted">
            Your projects, your tasks, on your machine.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
              e.target.value = "";
            }}
          />
          <button className="btn" onClick={() => fileInputRef.current?.click()}>
            Import
          </button>
          <button className="btn-primary" onClick={() => setShowNew(true)}>
            + New project
          </button>
        </div>
      </header>

      {importError && (
        <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {importError}
        </div>
      )}

      {projects === null ? (
        <p className="text-text-muted">Loading...</p>
      ) : projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center">
          <p className="text-text-muted">
            No projects yet. Create one, or import a project file to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div key={p.id} className="card group relative flex flex-col">
              <button
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-text-dim hover:text-red-400 transition"
                title="Delete project"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(p.id, p.name);
                }}
              >
                ×
              </button>
              <button
                className="text-left flex-1"
                onClick={() => router.push(`/projects/${p.id}`)}
              >
                <h3 className="font-medium truncate pr-5">{p.name}</h3>
                {p.description && (
                  <p className="mt-1 text-sm text-text-muted line-clamp-2">
                    {p.description}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-2 text-xs text-text-dim">
                  <span>
                    {p.taskCount} {p.taskCount === 1 ? "task" : "tasks"}
                  </span>
                  <span>·</span>
                  <span>Updated {new Date(p.updatedAt).toLocaleDateString()}</span>
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      <NewProjectDialog
        open={showNew}
        onClose={() => setShowNew(false)}
        onCreated={(id) => {
          setShowNew(false);
          router.push(`/projects/${id}`);
        }}
      />
    </div>
  );
}

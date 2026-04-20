"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Project } from "@/lib/types";
import KanbanBoard from "@/components/KanbanBoard";
import ClaudeChat from "@/components/ClaudeChat";

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${id}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Project not found.");
          return;
        }
        throw new Error(`Load failed (${res.status})`);
      }
      const data = await res.json();
      setProject(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateProject(patch: Partial<Project>) {
    if (!project) return;
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = await res.json();
      setProject(updated);
    }
  }

  function exportProject() {
    window.location.href = `/api/projects/${id}/export`;
  }

  if (loading) {
    return (
      <div className="p-10 text-text-muted">Loading...</div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-10">
        <p className="text-red-400 mb-4">{error || "Project not found."}</p>
        <button className="btn" onClick={() => router.push("/")}>
          Back to projects
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <header className="flex items-center gap-3 px-4 py-2.5 border-b border-border bg-bg-elev">
        <button
          className="btn-ghost"
          onClick={() => router.push("/")}
          title="All projects"
        >
          ← Projects
        </button>

        <div className="flex-1 min-w-0">
          {editingName ? (
            <input
              autoFocus
              className="input !py-1 !text-base font-medium"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => {
                if (draftName.trim() && draftName !== project.name) {
                  updateProject({ name: draftName.trim() });
                }
                setEditingName(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") {
                  setEditingName(false);
                  setDraftName(project.name);
                }
              }}
            />
          ) : (
            <button
              className="text-base font-medium truncate hover:text-accent-hi transition-colors"
              onClick={() => {
                setDraftName(project.name);
                setEditingName(true);
              }}
              title="Click to rename"
            >
              {project.name}
            </button>
          )}
          {project.description && (
            <p className="text-xs text-text-dim truncate">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-text-dim">
            {project.tasks.length} {project.tasks.length === 1 ? "task" : "tasks"}
          </span>
          <button className="btn" onClick={exportProject} title="Download JSON">
            Export
          </button>
          <button
            className={chatOpen ? "btn-primary" : "btn"}
            onClick={() => setChatOpen((v) => !v)}
          >
            {chatOpen ? "Hide Claude" : "Ask Claude"}
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 min-w-0">
          <KanbanBoard project={project} onChange={setProject} />
        </div>
        <ClaudeChat
          project={project}
          open={chatOpen}
          onClose={() => setChatOpen(false)}
        />
      </div>
    </div>
  );
}

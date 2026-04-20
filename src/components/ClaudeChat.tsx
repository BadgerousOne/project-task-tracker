"use client";

import { useEffect, useRef, useState } from "react";
import { Project } from "@/lib/types";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  project: Project;
  open: boolean;
  onClose: () => void;
}

const STORAGE_KEY_PREFIX = "task-tracker:chat:";

export default function ClaudeChat({ project, open, onClose }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persist chat per-project to localStorage so conversations survive refreshes.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEY_PREFIX + project.id);
    if (stored) {
      try {
        setMessages(JSON.parse(stored));
      } catch {
        // ignore
      }
    } else {
      setMessages([]);
    }
  }, [project.id]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      STORAGE_KEY_PREFIX + project.id,
      JSON.stringify(messages)
    );
  }, [messages, project.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    const newHistory: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(newHistory);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          message: text,
          history: messages,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Claude request failed");
      setMessages([...newHistory, { role: "assistant", content: body.reply }]);
    } catch (err: any) {
      setError(err.message);
      // Roll back the optimistic user message only if the request failed
      // before Claude responded — keep it visible so they can retry.
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    if (!confirm("Clear this conversation?")) return;
    setMessages([]);
  }

  const suggestions = [
    "Summarize what's in progress",
    "What are the highest-priority tasks?",
    "Break down the most complex task into subtasks",
    "What might be blocked or at risk?",
  ];

  if (!open) return null;

  return (
    <aside className="w-full sm:w-[420px] shrink-0 flex flex-col border-l border-border bg-bg-elev">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <h3 className="font-medium text-sm">Claude</h3>
          <p className="text-xs text-text-dim">
            Has context of this project
          </p>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button className="btn-ghost" onClick={clearChat} title="Clear chat">
              Clear
            </button>
          )}
          <button className="btn-ghost" onClick={onClose} title="Close">
            ×
          </button>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && !sending && (
          <div>
            <p className="text-sm text-text-muted mb-3">
              Ask me anything about this project. I can see all your tasks,
              columns, priorities, and due dates.
            </p>
            <div className="space-y-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  className="block w-full text-left text-xs px-2.5 py-1.5 rounded-md border border-border bg-bg hover:bg-bg-hi text-text-muted hover:text-text transition-colors"
                  onClick={() => setInput(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user"
                ? "rounded-lg bg-accent/10 border border-accent/20 px-3 py-2 ml-6"
                : "rounded-lg bg-bg border border-border px-3 py-2 mr-6"
            }
          >
            <div className="text-[10px] uppercase tracking-wide text-text-dim mb-1">
              {m.role === "user" ? "You" : "Claude"}
            </div>
            <div className="text-sm whitespace-pre-wrap leading-relaxed">
              {m.content}
            </div>
          </div>
        ))}

        {sending && (
          <div className="rounded-lg bg-bg border border-border px-3 py-2 mr-6">
            <div className="text-[10px] uppercase tracking-wide text-text-dim mb-1">
              Claude
            </div>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-text-dim animate-pulse"></span>
              <span
                className="w-1.5 h-1.5 rounded-full bg-text-dim animate-pulse"
                style={{ animationDelay: "150ms" }}
              ></span>
              <span
                className="w-1.5 h-1.5 rounded-full bg-text-dim animate-pulse"
                style={{ animationDelay: "300ms" }}
              ></span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-border">
        <div className="flex gap-2">
          <textarea
            className="textarea !min-h-[40px] !py-2"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask Claude... (Enter to send, Shift+Enter for newline)"
            disabled={sending}
          />
        </div>
        <div className="mt-2 flex justify-between items-center">
          <p className="text-[10px] text-text-dim">
            Press Enter to send
          </p>
          <button
            className="btn-primary"
            onClick={send}
            disabled={sending || !input.trim()}
          >
            {sending ? "Thinking..." : "Send"}
          </button>
        </div>
      </div>
    </aside>
  );
}

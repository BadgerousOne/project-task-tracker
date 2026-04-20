// ============================================================================
// Claude integration
// ----------------------------------------------------------------------------
// Wraps the Anthropic SDK. The API key is read from ANTHROPIC_API_KEY and
// NEVER sent to the browser — all Claude calls happen in the Next.js API
// route on the server side.
//
// The assistant receives a compact summary of the current project as its
// system prompt, so it can give grounded answers about your tasks.
// ============================================================================

import Anthropic from "@anthropic-ai/sdk";
import { Project } from "./types";

const DEFAULT_MODEL = "claude-sonnet-4-6";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Build a compact, readable summary of a project for use as context.
 * Structured markdown works well for Claude.
 */
export function projectToContext(project: Project): string {
  const columnById = new Map(project.columns.map((c) => [c.id, c.name]));
  const sections = project.columns.map((col) => {
    const tasksInCol = project.tasks
      .filter((t) => t.columnId === col.id)
      .sort((a, b) => a.order - b.order);
    if (tasksInCol.length === 0) return `### ${col.name}\n_(empty)_`;
    const lines = tasksInCol.map((t) => {
      const parts = [`- **${t.title}**`, `priority: ${t.priority}`];
      if (t.labels.length > 0) parts.push(`labels: ${t.labels.join(", ")}`);
      if (t.dueDate) parts.push(`due: ${t.dueDate.slice(0, 10)}`);
      if (t.assignee) parts.push(`assignee: ${t.assignee}`);
      const meta = parts.slice(1).join(" · ");
      const desc = t.description
        ? `\n    ${t.description.replace(/\n/g, "\n    ")}`
        : "";
      return `${parts[0]} — ${meta}${desc}`;
    });
    return `### ${col.name}\n${lines.join("\n")}`;
  });

  return [
    `# Project: ${project.name}`,
    project.description ? `\n${project.description}\n` : "",
    `**Columns:** ${project.columns.map((c) => c.name).join(" → ")}`,
    `**Total tasks:** ${project.tasks.length}`,
    "",
    ...sections,
  ].join("\n");
}

/**
 * Send a chat turn to Claude with project context baked into the system prompt.
 */
export async function chatWithClaude(
  project: Project,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Copy .env.example to .env.local and add your key."
    );
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.CLAUDE_MODEL || DEFAULT_MODEL;

  const systemPrompt = [
    "You are an AI assistant embedded inside a task-management tool called Task Tracker.",
    "The user is managing a specific project, and the project's current state is provided below.",
    "",
    "Your job is to help the user:",
    "  - break large tasks into smaller ones",
    "  - summarize what's in progress, what's blocked, and what's next",
    "  - suggest priorities and identify risks",
    "  - draft task descriptions or acceptance criteria",
    "",
    "Be concise and actionable. When you suggest concrete tasks, format them as a short bulleted list",
    "the user can copy into the board. Do NOT invent tasks that aren't grounded in what they've told you",
    "or what's in the project. When summarizing, prefer short prose.",
    "",
    "--- CURRENT PROJECT STATE ---",
    projectToContext(project),
  ].join("\n");

  const messages = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: userMessage },
  ];

  const response = await client.messages.create({
    model,
    max_tokens: 2048,
    system: systemPrompt,
    messages,
  });

  // Concatenate all text blocks in the response. We use a structural type
  // guard rather than importing a named type so this keeps working across
  // SDK version bumps.
  const text = response.content
    .filter(
      (block): block is { type: "text"; text: string } =>
        (block as any).type === "text" && typeof (block as any).text === "string"
    )
    .map((block) => block.text)
    .join("\n");

  return text;
}

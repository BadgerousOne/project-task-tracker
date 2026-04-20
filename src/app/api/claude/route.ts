import { NextRequest, NextResponse } from "next/server";
import { getProject } from "@/lib/storage";
import { chatWithClaude, ChatMessage } from "@/lib/claude";

export const dynamic = "force-dynamic";

// Keep the route alive long enough for slower models.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { projectId, message, history } = body;

  if (typeof projectId !== "string" || typeof message !== "string" || !message.trim()) {
    return NextResponse.json(
      { error: "projectId and a non-empty message are required." },
      { status: 400 }
    );
  }

  const project = await getProject(projectId);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const sanitizedHistory: ChatMessage[] = Array.isArray(history)
    ? history
        .filter(
          (m: any) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .map((m: any) => ({ role: m.role, content: m.content }))
    : [];

  try {
    const reply = await chatWithClaude(project, sanitizedHistory, message);
    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("Claude error:", err);
    return NextResponse.json(
      { error: err?.message || "Claude request failed." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { deleteProject, getProject, reorderColumn, saveProject } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface RouteCtx {
  params: { id: string };
}

export async function GET(_req: NextRequest, { params }: RouteCtx) {
  const project = await getProject(params.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  return NextResponse.json(project);
}

export async function PATCH(req: NextRequest, { params }: RouteCtx) {
  const body = await req.json().catch(() => ({}));
  const project = await getProject(params.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // Support two operations on this endpoint:
  // 1. Partial project patch (rename, change description, edit columns)
  // 2. Column reorder (drag-and-drop): { op: "reorder", columnId, orderedIds }

  if (body.op === "reorder" && typeof body.columnId === "string" && Array.isArray(body.orderedIds)) {
    await reorderColumn(params.id, body.columnId, body.orderedIds);
    const updated = await getProject(params.id);
    return NextResponse.json(updated);
  }

  const next = { ...project };
  if (typeof body.name === "string") next.name = body.name;
  if (typeof body.description === "string") next.description = body.description;
  if (Array.isArray(body.columns)) next.columns = body.columns;

  await saveProject(next);
  const updated = await getProject(params.id);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: RouteCtx) {
  await deleteProject(params.id);
  return NextResponse.json({ ok: true });
}

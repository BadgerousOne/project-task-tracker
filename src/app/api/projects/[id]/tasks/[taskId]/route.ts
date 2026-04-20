import { NextRequest, NextResponse } from "next/server";
import { deleteTask, updateTask } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface RouteCtx {
  params: { id: string; taskId: string };
}

export async function PATCH(req: NextRequest, { params }: RouteCtx) {
  const body = await req.json().catch(() => ({}));
  try {
    const task = await updateTask(params.id, params.taskId, body);
    return NextResponse.json(task);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteCtx) {
  try {
    await deleteTask(params.id, params.taskId);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

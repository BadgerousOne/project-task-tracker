import { NextRequest, NextResponse } from "next/server";
import { addTask } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface RouteCtx {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteCtx) {
  const body = await req.json().catch(() => ({}));
  if (typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }
  try {
    const task = await addTask(params.id, body);
    return NextResponse.json(task, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

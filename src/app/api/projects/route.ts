import { NextRequest, NextResponse } from "next/server";
import { createProject, listProjects } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const projects = await listProjects();
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name : "";
  const description = typeof body.description === "string" ? body.description : "";
  if (!name.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  const project = await createProject(name, description);
  return NextResponse.json(project, { status: 201 });
}

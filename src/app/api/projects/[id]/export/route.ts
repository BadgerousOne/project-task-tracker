import { NextRequest, NextResponse } from "next/server";
import { getProject } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface RouteCtx {
  params: { id: string };
}

export async function GET(_req: NextRequest, { params }: RouteCtx) {
  const project = await getProject(params.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // Return the raw project JSON, already migrated to the current schema,
  // with headers that tell the browser to download it as a file.
  const filename = `${project.name.replace(/[^A-Za-z0-9_-]+/g, "_")}-${project.id}.json`;
  return new NextResponse(JSON.stringify(project, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

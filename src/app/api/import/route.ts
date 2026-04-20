import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { saveProject, getProject } from "@/lib/storage";
import { migrateProject } from "@/lib/migrations";
import { CURRENT_SCHEMA_VERSION, Project } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Import a project from a JSON payload.
 *
 * Two modes:
 *   - Default: preserve the original id. If a project with that id already
 *     exists, return a 409 Conflict so the user can decide.
 *   - `?mode=duplicate`: always generate a fresh id. Use this for importing
 *     a second copy of an existing project.
 */
export async function POST(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("mode") || "preserve";

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Basic shape validation.
  if (!body || typeof body !== "object" || typeof body.name !== "string") {
    return NextResponse.json(
      { error: "Payload doesn't look like a Task Tracker project file." },
      { status: 400 }
    );
  }

  let migrated: Project;
  try {
    migrated = migrateProject(body) as Project;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  // Mode decides how to handle id conflicts.
  if (mode === "duplicate") {
    migrated = {
      ...migrated,
      id: nanoid(10),
      name: migrated.name + " (copy)",
      createdAt: new Date().toISOString(),
    };
  } else {
    const existing = await getProject(migrated.id);
    if (existing) {
      return NextResponse.json(
        {
          error: "A project with this id already exists.",
          conflictingId: migrated.id,
          hint: "Retry with ?mode=duplicate to import as a copy, or delete the existing project first.",
        },
        { status: 409 }
      );
    }
  }

  migrated.schemaVersion = CURRENT_SCHEMA_VERSION;
  await saveProject(migrated);
  return NextResponse.json(migrated, { status: 201 });
}

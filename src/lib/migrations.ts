// ============================================================================
// Schema Migrations
// ----------------------------------------------------------------------------
// When the shape of a persisted Project changes, add a migration function
// below and register it in `MIGRATIONS`. On load, the storage layer runs
// every migration whose source version is >= the file's current version,
// in order, until the file reaches CURRENT_SCHEMA_VERSION.
//
// This is how we guarantee existing projects keep working after upgrades.
//
// HOW TO ADD A MIGRATION
// ----------------------
// 1. Bump CURRENT_SCHEMA_VERSION in types.ts (e.g. 1 -> 2).
// 2. Add a function `v1ToV2(project: any): any` that transforms a v1 project
//    into a v2 project.
// 3. Register it: { from: 1, to: 2, migrate: v1ToV2 }.
// 4. Ship. Old files will be upgraded automatically next time they load.
// ============================================================================

import { CURRENT_SCHEMA_VERSION } from "./types";

interface Migration {
  from: number;
  to: number;
  migrate: (project: any) => any;
}

// No migrations yet — v0.1.0 is the first release.
// Example of what a future migration would look like:
//
// function v1ToV2(project: any): any {
//   // Say in v2 we added a `archived` boolean to each task.
//   return {
//     ...project,
//     schemaVersion: 2,
//     tasks: project.tasks.map((t: any) => ({ ...t, archived: false })),
//   };
// }
//
// const MIGRATIONS: Migration[] = [
//   { from: 1, to: 2, migrate: v1ToV2 },
// ];

const MIGRATIONS: Migration[] = [];

/**
 * Run every applicable migration to bring `project` up to CURRENT_SCHEMA_VERSION.
 * Throws if there is no migration path from the file's version to current.
 */
export function migrateProject(project: any): any {
  // Pre-v0.1 files may not have a schemaVersion at all — treat them as v1
  // with graceful defaults.
  let current: any = {
    schemaVersion: 1,
    ...project,
  };

  while (current.schemaVersion < CURRENT_SCHEMA_VERSION) {
    const next = MIGRATIONS.find((m) => m.from === current.schemaVersion);
    if (!next) {
      throw new Error(
        `No migration path from schemaVersion ${current.schemaVersion} to ${CURRENT_SCHEMA_VERSION}. ` +
          `This file may be corrupted or from a newer version of Task Tracker.`
      );
    }
    current = next.migrate(current);
    if (current.schemaVersion !== next.to) {
      throw new Error(
        `Migration from v${next.from} to v${next.to} did not set schemaVersion correctly.`
      );
    }
  }

  if (current.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Project file is from a newer version (v${current.schemaVersion}) than this app supports (v${CURRENT_SCHEMA_VERSION}). ` +
        `Please upgrade Task Tracker.`
    );
  }

  return current;
}

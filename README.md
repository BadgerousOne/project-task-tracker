# Task Tracker

A local-first, Jira-style task manager with built-in Claude AI assistance.
Runs on your machine, stores data as plain JSON files, and has a chat panel
that can see your current project's tasks and help you plan, prioritize,
break things down, and surface risks.

> **Version:** 0.1.0 (initial release — see [CHANGELOG.md](./CHANGELOG.md))

## Why this exists

Most task trackers live in the cloud and want to own your data. This one
doesn't. Every project is a JSON file on disk — portable, diffable, and
trivially backed up. It's designed to be cloned, customized, and iterated on
in your own GitHub repo.

## Features (v0.1.0)

- **Projects** — create as many as you want, each with its own board
- **Kanban board** — drag-and-drop between columns, default Backlog → To Do → In Progress → Review → Done
- **Rich tasks** — title, description, priority (low/medium/high/urgent), labels, assignee, due date
- **Filter and sort** — search by text, filter by priority/label, sort by priority/due date/created/updated/title
- **Claude integration** — chat panel that has full context of the current project
- **Import/Export** — each project is a standalone JSON file
- **Schema versioning** — built-in migration system so your data survives future updates

## Quick start

### 1. Prerequisites

- **Node.js 18.17+** (Next.js 14 requirement)
- An **Anthropic API key** — get one at https://console.anthropic.com/settings/keys

### 2. Install

```bash
git clone <your-fork-url> task-tracker
cd task-tracker
npm install
```

### 3. Configure your API key

```bash
cp .env.example .env.local
```

Open `.env.local` and paste your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

`.env.local` is gitignored — your key will not be committed.

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000 and create your first project.

## Getting it onto GitHub

From the project root:

```bash
git init
git add .
git commit -m "Initial commit — Task Tracker v0.1.0"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

### About committing your project data

By default, `data/projects/*.json` **is** tracked in git. This is intentional
— you get version history for your task changes alongside your code changes,
which is useful for a single-user tracker.

**To keep your project data private instead:** uncomment the last line in
`.gitignore`:

```
/data/projects/*.json
```

## Migration story (important!)

The whole design is built around making project data portable and
future-proof. Here's how it works:

### Moving a project to another install

Just copy the file. No export step required (though the UI provides one
too, as a convenience):

```bash
# On machine A
cp data/projects/abc123.json ~/backup/

# On machine B
cp ~/backup/abc123.json data/projects/
```

The next time you load the app, the project appears in the list.

### Import/Export in the UI

- **Export** — click the **Export** button on any project board to download
  that project as a JSON file.
- **Import** — on the home page, click **Import** and pick a `.json` file.
  If a project with the same id already exists, you'll be asked whether to
  import as a duplicate (with a fresh id and `(copy)` suffix).

### Schema versioning

Each project file includes a `schemaVersion` field. When a future release
changes the shape of the data, you don't have to do anything — the storage
layer runs registered migrations automatically on load and persists the
upgraded version.

To add a new migration (for maintainers):

1. Bump `CURRENT_SCHEMA_VERSION` in `src/lib/types.ts`.
2. Add a migration function to `src/lib/migrations.ts` and register it in
   the `MIGRATIONS` array. The file has a worked example in a comment.
3. Ship. Existing project files will be upgraded the next time they load.

This is why you can iterate on the data model without ever breaking existing
projects.

## Iterative development workflow

The suggested loop:

1. Make a small, focused change (one feature, one refactor, one bug fix).
2. Bump the patch version in `package.json` (e.g. `0.1.0` → `0.1.1`).
3. Add an entry to `CHANGELOG.md`.
4. Commit with a descriptive message.
5. Push to GitHub.

For schema changes, always add a migration in the same commit — that way
you can never accidentally ship a breaking change.

## Using Claude inside the app

Every project board has an **Ask Claude** button in the header. Clicking it
opens a chat panel on the right. Claude receives a structured summary of
your current project (all columns, all tasks, their priorities, due dates,
and assignees) as its system prompt, so it can give grounded answers.

Good things to ask:
- "Summarize what's in progress"
- "What's the most important thing to work on next?"
- "Break down [task name] into smaller subtasks"
- "What might be blocked or at risk?"
- "Draft acceptance criteria for [task]"
- "Are there any tasks that look redundant or overlapping?"

The chat history is stored in your browser's `localStorage` per project,
so conversations persist across refreshes but stay local to your machine.

### Changing the model

Set `CLAUDE_MODEL` in `.env.local`. Available options:

- `claude-sonnet-4-6` (default) — best balance of speed, cost, and capability
- `claude-opus-4-7` — most capable, more expensive, slower
- `claude-haiku-4-5` — fastest and cheapest

## Project structure

```
task-tracker/
├── data/projects/              # JSON file per project (your data)
├── src/
│   ├── app/
│   │   ├── page.tsx            # Home — project list
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── projects/[id]/      # Per-project board view
│   │   └── api/
│   │       ├── projects/       # REST endpoints for projects & tasks
│   │       ├── import/         # Import a project JSON file
│   │       └── claude/         # Claude chat endpoint
│   ├── components/
│   │   ├── ProjectList.tsx
│   │   ├── NewProjectDialog.tsx
│   │   ├── KanbanBoard.tsx     # The main drag-and-drop board
│   │   ├── TaskCard.tsx
│   │   ├── TaskDialog.tsx
│   │   └── ClaudeChat.tsx
│   └── lib/
│       ├── types.ts            # Data types & schema version
│       ├── storage.ts          # JSON file persistence (CRUD)
│       ├── migrations.ts       # Schema migration framework
│       └── claude.ts           # Anthropic SDK wrapper
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── postcss.config.js
├── .env.example
├── .gitignore
├── CHANGELOG.md
└── README.md
```

## Roadmap ideas for future iterations

Things that are natural next steps if you want to keep building:

- Custom columns per project (add/rename/delete/reorder columns)
- Subtasks / checklists
- Markdown rendering in task descriptions
- Task comments / activity log
- "Ask Claude to create tasks from this" — Claude tool-use to create tasks directly
- Keyboard shortcuts (j/k navigation, N for new task, etc.)
- Archive view for completed tasks
- Burn-down / throughput charts
- Multi-user mode with auth (would need a real database)

## License

MIT — do whatever you want with this. It's your tracker.

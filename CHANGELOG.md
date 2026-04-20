# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [0.1.0] — 2026-04-19

Initial release.

### Added
- Projects with create / rename / delete
- Kanban board with five default columns (Backlog, To Do, In Progress, Review, Done)
- Drag-and-drop between and within columns (HTML5 native drag API)
- Tasks with title, description, priority, labels, assignee, due date
- Filter tasks by search text, priority, and label
- Sort tasks by manual order, priority, due date, created/updated date, or title
- Per-project export (download JSON) and import (upload JSON)
- Schema versioning framework (`schemaVersion: 1`) so future changes can migrate old project files automatically
- Claude chat panel with full project context as system prompt
- Chat history persisted per-project in browser `localStorage`
- Configurable model via `CLAUDE_MODEL` env var (defaults to `claude-sonnet-4-6`)

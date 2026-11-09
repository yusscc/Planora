# Planora delivery roadmap

This roadmap turns the product brief into reviewable delivery tracks. The initial frontend milestone is implemented on `main`; the remaining tracks prepare Planora for production data and multi-user workflows.

## Milestone 1 — Frontend foundation

- [x] Establish the React, TypeScript, Vite, ESLint, and CI toolchain.
- [x] Define the indigo Planora design system and responsive application shell.
- [x] Build Dashboard, Projects, Tasks, Kanban, Calendar, Team, and Reports views.
- [x] Add task creation and editing, task search, and Kanban drag and drop.
- [x] Bundle Inter locally and validate production builds.

## Milestone 2 — Product data

- [x] Define the API contract and persistence model for users, workspaces, projects, and tasks.
- [x] Replace component-owned sample records with query and mutation hooks.
- [x] Add a persisted workspace session, memberships, and role-based permissions.
- [x] Persist Kanban ordering and optimistic updates.

The milestone uses a browser repository adapter so the frontend works without an external service. The typed `WorkspaceRepository` contract is the integration boundary for a future HTTP or database-backed adapter. See [Data architecture](DATA_ARCHITECTURE.md).

## Milestone 3 — Collaboration

- [x] Add task comments, attachment metadata, mentions, and an activity log.
- [x] Add notifications and user preferences.
- [x] Implement project and team invitation flows.
- [x] Add calendar event creation and deadline editing.

Collaboration records use schema version 2 and migrate existing version 1 browser data in place. See [Collaboration model](COLLABORATION.md).

## Milestone 4 — Quality and release

- [x] Add component and interaction tests for task editing and Kanban movement.
- [x] Add end-to-end coverage for core project-management flows.
- [x] Run accessibility checks and keyboard testing.
- [x] Add production observability, error handling, and deployment configuration.

CI runs linting, unit tests, production builds, browser flows, and axe checks. GitHub Pages publishing remains a manual workflow so releases are intentional. See [Quality and release](QUALITY.md).

## Milestone 5 — Productivity and data portability

- [x] Add Ctrl/Cmd-K global search across tasks, projects, and teammates.
- [x] Add functional task search, status and priority filters, and sorting.
- [x] Export task reports as CSV.
- [x] Export and restore validated workspace backups.

These workflows remain local-first and require no external account or service. See [Productivity workflows](PRODUCTIVITY.md).

## Design review dependency

The supplied Dribbble pages must be reviewed once the environment can access `dribbble.com`. The current implementation follows the written design constraints without copying proprietary assets. A focused visual review should cover spacing, card density, hierarchy, responsive behavior, and interaction states.

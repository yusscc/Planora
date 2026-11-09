# Planora delivery roadmap

This roadmap turns the product brief into reviewable delivery tracks. The initial frontend milestone is implemented on `main`; the remaining tracks prepare Planora for production data and multi-user workflows.

## Milestone 1 — Frontend foundation

- [x] Establish the React, TypeScript, Vite, ESLint, and CI toolchain.
- [x] Define the indigo Planora design system and responsive application shell.
- [x] Build Dashboard, Projects, Tasks, Kanban, Calendar, Team, and Reports views.
- [x] Add task creation and editing, task search, and Kanban drag and drop.
- [x] Bundle Inter locally and validate production builds.

## Milestone 2 — Product data

- [ ] Define the API contract and persistence model for users, workspaces, projects, and tasks.
- [ ] Replace sample records with query and mutation hooks.
- [ ] Add authentication, workspace membership, and role-based permissions.
- [ ] Persist Kanban ordering and optimistic updates.

## Milestone 3 — Collaboration

- [ ] Add task comments, attachments, mentions, and an activity log.
- [ ] Add notifications and user preferences.
- [ ] Implement project and team invitation flows.
- [ ] Add calendar event creation and deadline editing.

## Milestone 4 — Quality and release

- [ ] Add component and interaction tests for task editing and Kanban movement.
- [ ] Add end-to-end coverage for core project-management flows.
- [ ] Run accessibility checks and keyboard testing.
- [ ] Add production observability, error handling, and deployment configuration.

## Design review dependency

The supplied Dribbble pages must be reviewed once the environment can access `dribbble.com`. The current implementation follows the written design constraints without copying proprietary assets. A focused visual review should cover spacing, card density, hierarchy, responsive behavior, and interaction states.

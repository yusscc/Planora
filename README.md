# Planora

Planora is a responsive project-management workspace built with React, TypeScript, and Vite. It includes dashboard analytics, project and task views, a working drag-and-drop Kanban board, a calendar, team management, reports, and editable task details.

## Development

```bash
npm ci
npm run dev
```

Use `npm run build` and `npm run lint` before submitting changes.

Run `npm test` for unit and interaction coverage and `npm run test:e2e` for browser flows and accessibility checks. See [docs/QUALITY.md](docs/QUALITY.md) for CI and release details.

## Product areas

- Dashboard overview and activity metrics
- Project portfolio and progress tracking
- Searchable task list and task detail editing
- Drag-and-drop Kanban workflow
- Calendar schedule
- Team directory and capacity
- Delivery reports
- Versioned local persistence behind a typed repository contract
- Persisted workspace sessions with admin, member, and viewer permissions
- Task discussions, mentions, notification preferences, and activity history
- Workspace invitations and shared calendar events
- Global workspace search, task filters, CSV reports, and portable JSON backups

The UI follows Planora's indigo design system with an 8px spacing scale, Inter typography, accessible controls, and responsive layouts.

Product data currently uses a local browser adapter. See [docs/DATA_ARCHITECTURE.md](docs/DATA_ARCHITECTURE.md) for the model and backend integration boundary.

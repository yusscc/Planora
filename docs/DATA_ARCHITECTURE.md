# Data architecture

Planora's UI reads and writes product data through the `WorkspaceRepository` contract in `src/data/types.ts`. Components do not call browser storage directly, which keeps the application ready for a remote API adapter.

## Model

The versioned workspace snapshot contains:

- workspace identity;
- users and workspace memberships;
- the persisted authenticated session and role;
- projects and project membership codes;
- tasks, Kanban status, and stable column order.

`admin`, `member`, and `viewer` roles map to explicit capabilities in `useWorkspace`. The access selector switches between seeded workspace memberships to exercise each authenticated state. Viewers can inspect task details but cannot create, edit, or move tasks.

## Mutations

Task edits and Kanban moves use optimistic updates. The hook updates the interface immediately, calls the repository, and restores the previous snapshot if persistence fails. Errors appear as a dismissible application message.

## Current adapter

`LocalWorkspaceRepository` stores the versioned snapshot under `planora.workspace.v1` in `localStorage`. Initial data is copied from `src/data/seed.ts` only when no saved workspace exists or stored data cannot be read.

To connect a backend, implement `WorkspaceRepository` with authenticated HTTP calls and inject that adapter into `useWorkspace`. The UI mutation and rollback behavior can remain unchanged.

The repository also owns JSON export and validated restore operations. Imports require schema version 2 plus workspace, user, project, and task collections before replacing persisted data.

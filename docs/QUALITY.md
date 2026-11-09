# Quality and release

## Automated checks

- `npm run lint` validates TypeScript and React hook rules.
- `npm test` runs repository, migration, observability, task-editing, permission, and keyboard interaction tests in Vitest.
- `npm run test:e2e` runs core task creation, Kanban persistence, keyboard navigation, and WCAG A/AA axe checks in Chromium.
- `npm run build` runs strict TypeScript compilation and creates the production bundle.

CI runs these checks on pushes to `main` and on pull requests. The browser job installs the pinned Playwright Chromium build on the GitHub runner.

## Error handling

The application error boundary shows a recoverable reload screen when React rendering fails. Global errors and unhandled promise rejections are recorded in a bounded local diagnostic history. Diagnostics remain on the device and never interrupt the primary workflow.

## Release

The `Publish GitHub Pages` workflow is manually triggered from GitHub Actions. It reruns tests, builds with the `/Planora/` asset base, uploads the static artifact, and deploys through GitHub’s official Pages action. Manual triggering prevents a normal code push from publishing automatically.

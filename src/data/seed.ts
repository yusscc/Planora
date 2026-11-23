import { addDays, todayISO } from '../dates'
import type { ChecklistItem, Task, WorkspaceSnapshot } from './types'

// Demo dates are relative to the day the app is opened, so the workspace never looks stale.
const today = todayISO()
const day = (offset: number) => addDays(today, offset)
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
const now = ago(30)

const projectNames: Record<string, string> = { prj_web: 'Web Platform', prj_mobile: 'Mobile App', prj_growth: 'Growth Analytics', prj_design: 'Design System' }

const task = (id: number, projectId: string, title: string, status: Task['status'], priority: Task['priority'], due: number, assignees: string[], comments: number, files: number, description: string, order: number, checklist?: ChecklistItem[]): Task =>
  ({ id, workspaceId: 'ws_planora', projectId, project: projectNames[projectId], title, status, priority, due: day(due), assignees, comments, files, description, order, updatedAt: now, ...(checklist && { checklist }) })

const check = (taskId: number, items: [string, boolean][]): ChecklistItem[] => items.map(([text, done], index) => ({ id: `chk_${taskId}_${index + 1}`, text, done }))

export const initialSnapshot: WorkspaceSnapshot = {
  version: 2,
  workspace: { id: 'ws_planora', name: 'Planora Product', slug: 'planora-product' },
  users: [
    { id: 'usr_aylin', code: 'AM', name: 'Aylin Mammadli', jobTitle: 'Product Designer', color: '#b45309' },
    { id: 'usr_rauf', code: 'RK', name: 'Rauf Karimov', jobTitle: 'Frontend Engineer', color: '#1d4ed8' },
    { id: 'usr_yusif', code: 'YA', name: 'Yusif Alizada', jobTitle: 'Product Manager', color: '#be185d' },
    { id: 'usr_tural', code: 'TS', name: 'Tural Safarov', jobTitle: 'Backend Engineer', color: '#0e7490' },
    { id: 'usr_nigar', code: 'NA', name: 'Nigar Aliyeva', jobTitle: 'Data Analyst', color: '#047857' },
    { id: 'usr_elvin', code: 'EM', name: 'Elvin Mirzayev', jobTitle: 'QA Engineer', color: '#6d28d9' },
  ],
  memberships: [
    { workspaceId: 'ws_planora', userId: 'usr_yusif', role: 'admin' },
    { workspaceId: 'ws_planora', userId: 'usr_aylin', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_rauf', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_tural', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_nigar', role: 'viewer' },
    { workspaceId: 'ws_planora', userId: 'usr_elvin', role: 'member' },
  ],
  projects: [
    { id: 'prj_web', workspaceId: 'ws_planora', name: 'Web Platform', icon: 'WP', color: '#1d4ed8', description: 'Customer-facing web app: accounts, billing and settings.', due: day(19), memberCodes: ['RK', 'TS', 'EM'] },
    { id: 'prj_mobile', workspaceId: 'ws_planora', name: 'Mobile App', icon: 'MA', color: '#be185d', description: 'Native iOS and Android release of the Planora client.', due: day(33), memberCodes: ['AM', 'YA', 'RK'] },
    { id: 'prj_growth', workspaceId: 'ws_planora', name: 'Growth Analytics', icon: 'GA', color: '#0e7490', description: 'Funnel tracking, dashboards and stakeholder reporting.', due: day(11), memberCodes: ['NA', 'TS'] },
    { id: 'prj_design', workspaceId: 'ws_planora', name: 'Design System', icon: 'DS', color: '#b45309', description: 'Shared components, tokens and accessibility guidelines.', due: day(24), memberCodes: ['AM', 'RK', 'EM'] },
  ],
  tasks: [
    task(1, 'prj_mobile', 'Research onboarding patterns', 'Backlog', 'Medium', 5, ['AM'], 3, 2, 'Review onboarding patterns and summarize the strongest concepts for the new mobile experience.', 0),
    task(2, 'prj_growth', 'Define analytics events', 'Backlog', 'High', 7, ['NA', 'TS'], 6, 1, 'Map the core activation funnel and document the required tracking events.', 1),
    task(3, 'prj_web', 'Build account settings', 'In Progress', 'High', 2, ['RK'], 8, 4, 'Implement profile, notification, and security settings with responsive states.', 0, check(3, [['Profile form', true], ['Notification toggles', true], ['Password change', false], ['Mobile layout', false]])),
    task(4, 'prj_design', 'Create empty states', 'In Progress', 'Low', 9, ['AM', 'YA'], 2, 5, 'Create a reusable empty-state pattern for the core product surfaces.', 1),
    task(5, 'prj_web', 'QA billing flow', 'Review', 'High', 0, ['EM', 'TS'], 12, 3, 'Validate plan upgrades, invoices, retries, and cancellation across target browsers.', 0),
    task(6, 'prj_mobile', 'Finalize launch checklist', 'Review', 'Medium', 3, ['YA'], 7, 2, 'Confirm release ownership and close remaining launch dependencies.', 1, check(6, [['App store screenshots', true], ['Release notes', false], ['Support team briefing', false]])),
    task(7, 'prj_design', 'Navigation accessibility', 'Completed', 'Medium', -2, ['RK', 'EM'], 4, 1, 'Improve keyboard navigation and focus treatment across global navigation.', 0),
    task(8, 'prj_growth', 'Q4 stakeholder report', 'Completed', 'Low', -4, ['NA'], 5, 6, 'Package the Q4 performance narrative and supporting charts for leadership.', 1),
    task(9, 'prj_web', 'Set up error monitoring', 'Completed', 'Medium', -6, ['TS'], 3, 1, 'Capture client errors and route alerts to the on-call channel.', 2),
    task(10, 'prj_web', 'Migrate auth to tokens', 'Backlog', 'High', 12, ['TS', 'RK'], 1, 0, 'Replace session cookies with short-lived access tokens and a refresh flow.', 2),
    task(11, 'prj_mobile', 'Push notification settings', 'In Progress', 'Medium', -1, ['RK'], 4, 2, 'Let users choose which events send push notifications.', 2),
    task(12, 'prj_design', 'Button and input tokens', 'Completed', 'Low', -8, ['AM'], 6, 3, 'Document sizes, states and colour tokens for buttons and inputs.', 3),
    task(13, 'prj_growth', 'Retention cohort dashboard', 'In Progress', 'Medium', 6, ['NA'], 2, 1, 'Build weekly retention cohorts by signup source.', 3),
    task(14, 'prj_design', 'Dark mode palette', 'Backlog', 'Low', 16, ['AM', 'EM'], 0, 0, 'Propose an accessible dark palette for core surfaces.', 3),
  ],
  session: { userId: 'usr_yusif', workspaceId: 'ws_planora', role: 'admin' },
  comments: [
    { id: 'cmt_1', taskId: 5, authorId: 'usr_elvin', body: 'The retry flow is ready for a final review. @TS can you verify the webhook response?', mentionCodes: ['TS'], createdAt: ago(80) },
    { id: 'cmt_2', taskId: 5, authorId: 'usr_tural', body: 'Verified. I attached the latest API response sample.', mentionCodes: [], attachmentName: 'billing-response.json', createdAt: ago(65) },
  ],
  activity: [
    { id: 'act_1', workspaceId: 'ws_planora', actorId: 'usr_tural', kind: 'comment', summary: 'commented on QA billing flow', target: 'QA billing flow', createdAt: ago(65) },
    { id: 'act_2', workspaceId: 'ws_planora', actorId: 'usr_elvin', kind: 'comment', summary: 'commented on QA billing flow', target: 'QA billing flow', createdAt: ago(80) },
    { id: 'act_3', workspaceId: 'ws_planora', actorId: 'usr_rauf', kind: 'task_moved', summary: 'moved Navigation accessibility to Completed', target: 'Navigation accessibility', extra: 'Completed', createdAt: ago(140) },
    { id: 'act_4', workspaceId: 'ws_planora', actorId: 'usr_nigar', kind: 'task_updated', summary: 'created Retention cohort dashboard', target: 'Retention cohort dashboard', extra: 'created', createdAt: ago(300) },
    { id: 'act_5', workspaceId: 'ws_planora', actorId: 'usr_yusif', kind: 'event_created', summary: 'scheduled Release planning', target: 'Release planning', extra: day(8), createdAt: ago(1500) },
  ],
  notifications: [
    { id: 'not_1', userId: 'usr_yusif', title: 'Task ready for review', detail: 'Finalize launch checklist moved to Review.', read: false, createdAt: ago(75) },
    { id: 'not_2', userId: 'usr_yusif', title: 'New mention', detail: 'You were mentioned in Create empty states.', taskTitle: 'Create empty states', read: false, createdAt: ago(90) },
  ],
  preferences: [
    { userId: 'usr_yusif', taskUpdates: true, mentions: true, weeklyDigest: true },
    { userId: 'usr_aylin', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_rauf', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_tural', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_nigar', taskUpdates: false, mentions: true, weeklyDigest: true },
    { userId: 'usr_elvin', taskUpdates: true, mentions: true, weeklyDigest: false },
  ],
  invitations: [],
  calendarEvents: [
    { id: 'evt_1', workspaceId: 'ws_planora', title: 'Design critique', date: day(1), color: '#6d28d9' },
    { id: 'evt_2', workspaceId: 'ws_planora', title: 'Release planning', date: day(8), color: '#be185d' },
    { id: 'evt_3', workspaceId: 'ws_planora', title: 'Sprint retrospective', date: day(-3), color: '#047857' },
  ],
}

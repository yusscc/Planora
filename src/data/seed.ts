import type { WorkspaceSnapshot } from './types'

const now = '2026-11-09T08:00:00.000Z'

export const initialSnapshot: WorkspaceSnapshot = {
  version: 2,
  workspace: { id: 'ws_planora', name: 'Planora Product', slug: 'planora-product' },
  users: [
    { id: 'usr_aylin', code: 'AM', name: 'Aylin Mammadli', jobTitle: 'Product Designer', color: '#f59e0b' },
    { id: 'usr_rauf', code: 'RK', name: 'Rauf Karimov', jobTitle: 'Frontend Engineer', color: '#4f46e5' },
    { id: 'usr_leyla', code: 'LN', name: 'Leyla Nabiyeva', jobTitle: 'Product Manager', color: '#ec4899' },
    { id: 'usr_tural', code: 'TS', name: 'Tural Safarov', jobTitle: 'Backend Engineer', color: '#0ea5e9' },
    { id: 'usr_nigar', code: 'NA', name: 'Nigar Aliyeva', jobTitle: 'Data Analyst', color: '#10b981' },
    { id: 'usr_elvin', code: 'EM', name: 'Elvin Mirzayev', jobTitle: 'QA Engineer', color: '#8b5cf6' },
  ],
  memberships: [
    { workspaceId: 'ws_planora', userId: 'usr_leyla', role: 'admin' },
    { workspaceId: 'ws_planora', userId: 'usr_aylin', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_rauf', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_tural', role: 'member' },
    { workspaceId: 'ws_planora', userId: 'usr_nigar', role: 'viewer' },
    { workspaceId: 'ws_planora', userId: 'usr_elvin', role: 'member' },
  ],
  projects: [
    { id: 'prj_web', workspaceId: 'ws_planora', name: 'Web Platform', icon: 'WP', color: '#4f46e5', progress: 72, taskCount: 24, due: 'Nov 28', memberCodes: ['RK', 'TS', 'EM'] },
    { id: 'prj_mobile', workspaceId: 'ws_planora', name: 'Mobile App', icon: 'MA', color: '#ec4899', progress: 48, taskCount: 18, due: 'Dec 12', memberCodes: ['AM', 'LN', 'RK'] },
    { id: 'prj_growth', workspaceId: 'ws_planora', name: 'Growth Analytics', icon: 'GA', color: '#0ea5e9', progress: 84, taskCount: 12, due: 'Nov 20', memberCodes: ['NA', 'TS'] },
    { id: 'prj_design', workspaceId: 'ws_planora', name: 'Design System', icon: 'DS', color: '#f59e0b', progress: 61, taskCount: 32, due: 'Dec 03', memberCodes: ['AM', 'RK', 'EM'] },
  ],
  tasks: [
    { id: 1, workspaceId: 'ws_planora', projectId: 'prj_mobile', title: 'Research onboarding patterns', project: 'Mobile App', status: 'Backlog', priority: 'Medium', due: 'Nov 14', assignees: ['AM'], comments: 3, files: 2, description: 'Review onboarding patterns and summarize the strongest concepts for the new mobile experience.', order: 0, updatedAt: now },
    { id: 2, workspaceId: 'ws_planora', projectId: 'prj_growth', title: 'Define analytics events', project: 'Growth Analytics', status: 'Backlog', priority: 'High', due: 'Nov 16', assignees: ['NA', 'TS'], comments: 6, files: 1, description: 'Map the core activation funnel and document the required tracking events.', order: 1, updatedAt: now },
    { id: 3, workspaceId: 'ws_planora', projectId: 'prj_web', title: 'Build account settings', project: 'Web Platform', status: 'In Progress', priority: 'High', due: 'Nov 11', assignees: ['RK'], comments: 8, files: 4, description: 'Implement profile, notification, and security settings with responsive states.', order: 0, updatedAt: now },
    { id: 4, workspaceId: 'ws_planora', projectId: 'prj_design', title: 'Create empty states', project: 'Design System', status: 'In Progress', priority: 'Low', due: 'Nov 18', assignees: ['AM', 'LN'], comments: 2, files: 5, description: 'Create a reusable empty-state pattern for the core product surfaces.', order: 1, updatedAt: now },
    { id: 5, workspaceId: 'ws_planora', projectId: 'prj_web', title: 'QA billing flow', project: 'Web Platform', status: 'Review', priority: 'High', due: 'Today', assignees: ['EM', 'TS'], comments: 12, files: 3, description: 'Validate plan upgrades, invoices, retries, and cancellation across target browsers.', order: 0, updatedAt: now },
    { id: 6, workspaceId: 'ws_planora', projectId: 'prj_mobile', title: 'Finalize launch checklist', project: 'Mobile App', status: 'Review', priority: 'Medium', due: 'Nov 12', assignees: ['LN'], comments: 7, files: 2, description: 'Confirm release ownership and close remaining launch dependencies.', order: 1, updatedAt: now },
    { id: 7, workspaceId: 'ws_planora', projectId: 'prj_design', title: 'Navigation accessibility', project: 'Design System', status: 'Completed', priority: 'Medium', due: 'Nov 07', assignees: ['RK', 'EM'], comments: 4, files: 1, description: 'Improve keyboard navigation and focus treatment across global navigation.', order: 0, updatedAt: now },
    { id: 8, workspaceId: 'ws_planora', projectId: 'prj_growth', title: 'Q4 stakeholder report', project: 'Growth Analytics', status: 'Completed', priority: 'Low', due: 'Nov 05', assignees: ['NA'], comments: 5, files: 6, description: 'Package the Q4 performance narrative and supporting charts for leadership.', order: 1, updatedAt: now },
  ],
  session: { userId: 'usr_leyla', workspaceId: 'ws_planora', role: 'admin' },
  comments: [
    { id: 'cmt_1', taskId: 5, authorId: 'usr_elvin', body: 'The retry flow is ready for a final review. @TS can you verify the webhook response?', mentionCodes: ['TS'], createdAt: '2026-11-09T07:40:00.000Z' },
    { id: 'cmt_2', taskId: 5, authorId: 'usr_tural', body: 'Verified. I attached the latest API response sample.', mentionCodes: [], attachmentName: 'billing-response.json', createdAt: '2026-11-09T07:52:00.000Z' },
  ],
  activity: [
    { id: 'act_1', workspaceId: 'ws_planora', actorId: 'usr_elvin', kind: 'comment', summary: 'commented on QA billing flow', createdAt: '2026-11-09T07:40:00.000Z' },
    { id: 'act_2', workspaceId: 'ws_planora', actorId: 'usr_rauf', kind: 'task_moved', summary: 'moved Navigation accessibility to Completed', createdAt: '2026-11-09T07:15:00.000Z' },
  ],
  notifications: [
    { id: 'not_1', userId: 'usr_leyla', title: 'Task ready for review', detail: 'Finalize launch checklist moved to Review.', read: false, createdAt: '2026-11-09T07:45:00.000Z' },
    { id: 'not_2', userId: 'usr_leyla', title: 'New mention', detail: 'Aylin mentioned you in Create empty states.', read: false, createdAt: '2026-11-09T07:30:00.000Z' },
  ],
  preferences: [
    { userId: 'usr_leyla', taskUpdates: true, mentions: true, weeklyDigest: true },
    { userId: 'usr_aylin', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_rauf', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_tural', taskUpdates: true, mentions: true, weeklyDigest: false },
    { userId: 'usr_nigar', taskUpdates: false, mentions: true, weeklyDigest: true },
    { userId: 'usr_elvin', taskUpdates: true, mentions: true, weeklyDigest: false },
  ],
  invitations: [],
  calendarEvents: [
    { id: 'evt_1', workspaceId: 'ws_planora', title: 'Design critique', day: 10, color: '#4f46e5' },
    { id: 'evt_2', workspaceId: 'ws_planora', title: 'Release planning', day: 17, color: '#ec4899' },
  ],
}

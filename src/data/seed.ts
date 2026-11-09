import type { WorkspaceSnapshot } from './types'

const now = '2026-11-09T08:00:00.000Z'

export const initialSnapshot: WorkspaceSnapshot = {
  version: 1,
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
}

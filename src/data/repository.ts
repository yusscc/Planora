import { initialSnapshot } from './seed'
import { legacyDate } from '../dates'
import { renameLegacyDemo } from '../auth'
import type { CalendarEvent, Notification, Project, Session, Task, TaskStatus, User, UserPreferences, WorkspaceRepository, WorkspaceRole, WorkspaceSnapshot } from './types'

const STORAGE_KEY = 'planora.workspace.v1'

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

// Older saved workspaces used free-text due dates ("Nov 14", "Today") and November-only event days.
function normalize(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  snapshot.tasks = snapshot.tasks.map(task => ({ ...task, due: legacyDate(task.due) }))
  snapshot.projects = snapshot.projects.map(project => ({ ...project, due: legacyDate(project.due) }))
  snapshot.calendarEvents = (snapshot.calendarEvents ?? []).map(event => {
    const legacy = event as CalendarEvent & { day?: number }
    return legacy.date ? event : { ...event, date: `2026-11-${String(legacy.day ?? 1).padStart(2, '0')}` }
  })
  return snapshot
}

function read(): WorkspaceSnapshot {
  const raw = localStorage.getItem(STORAGE_KEY)
  // Seeded demo person renamed from Leyla Nabiyeva (LN) to Yusif Alizada (YA); the seed texts are unique enough for a plain replace.
  const stored = raw && raw.includes('usr_leyla') ? renameLegacyDemo(raw).replaceAll('"LN"', '"YA"').replaceAll('@LN', '@YA').replaceAll('Leyla Nabiyeva', 'Yusif Alizada') : raw
  if (!stored) return clone(initialSnapshot)
  try {
    const snapshot = JSON.parse(stored) as Partial<WorkspaceSnapshot> & { version?: number }
    if (snapshot.version === 2) return normalize(snapshot as WorkspaceSnapshot)
    if (snapshot.version === 1) {
      const defaults = clone(initialSnapshot)
      return normalize({ ...defaults, ...snapshot, version: 2, comments: [], activity: [], notifications: defaults.notifications, preferences: defaults.preferences, invitations: [], calendarEvents: defaults.calendarEvents })
    }
    return clone(initialSnapshot)
  } catch {
    return clone(initialSnapshot)
  }
}

const uid = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

function write(snapshot: WorkspaceSnapshot) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
}

class LocalWorkspaceRepository implements WorkspaceRepository {
  async getSnapshot() { return read() }

  async saveTask(task: Task) {
    const snapshot = read()
    const saved = { ...task, updatedAt: new Date().toISOString() }
    const index = snapshot.tasks.findIndex(item => item.id === task.id)
    if (index >= 0) snapshot.tasks[index] = saved
    else snapshot.tasks.push(saved)
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'task_updated', summary: `${index >= 0 ? 'updated' : 'created'} ${saved.title}`, target: saved.title, extra: index >= 0 ? 'updated' : 'created', createdAt: saved.updatedAt })
    write(snapshot)
    return clone(saved)
  }

  async deleteTask(taskId: number) {
    const snapshot = read()
    const task = snapshot.tasks.find(item => item.id === taskId)
    if (!task) throw new Error(`Task ${taskId} not found`)
    snapshot.tasks = snapshot.tasks.filter(item => item.id !== taskId)
    snapshot.comments = snapshot.comments.filter(item => item.taskId !== taskId)
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'task_updated', summary: `deleted ${task.title}`, target: task.title, extra: 'deleted', createdAt: new Date().toISOString() })
    write(snapshot)
    return clone(snapshot)
  }

  async moveTask(taskId: number, status: TaskStatus, order: number) {
    const snapshot = read()
    const task = snapshot.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Task not found')
    task.status = status
    task.order = order
    task.updatedAt = new Date().toISOString()
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'task_moved', summary: `moved ${task.title} to ${status}`, target: task.title, extra: status, createdAt: task.updatedAt })
    write(snapshot)
    return clone(task)
  }

  async updateSession(role: WorkspaceRole): Promise<Session> {
    const snapshot = read()
    // Previews the signed-in person with another role; it does not switch to a different person.
    snapshot.session = { ...snapshot.session, role }
    write(snapshot)
    return clone(snapshot.session)
  }

  async startSession(userId: string) {
    const snapshot = read()
    if (!snapshot.users.some(user => user.id === userId)) throw new Error(`User ${userId} not found`)
    const membership = snapshot.memberships.find(item => item.userId === userId)
    snapshot.session = { userId, workspaceId: snapshot.workspace.id, role: membership?.role ?? 'member' }
    write(snapshot)
    return clone(snapshot)
  }

  async saveUser(user: User, role: WorkspaceRole = 'member') {
    const snapshot = read()
    const index = snapshot.users.findIndex(item => item.id === user.id)
    if (index >= 0) snapshot.users[index] = user
    else {
      if (snapshot.users.some(item => item.code === user.code)) throw new Error(`Code ${user.code} is taken`)
      snapshot.users.push(user)
      snapshot.memberships.push({ workspaceId: snapshot.workspace.id, userId: user.id, role })
      snapshot.preferences.push({ userId: user.id, taskUpdates: true, mentions: true, weeklyDigest: false })
    }
    write(snapshot)
    return clone(snapshot)
  }

  async addComment(taskId: number, body: string, attachmentName?: string) {
    const snapshot = read()
    const task = snapshot.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Task not found')
    const mentionCodes = [...body.matchAll(/@([A-Z]{2})\b/g)].map(match => match[1]).filter(code => snapshot.users.some(user => user.code === code))
    const createdAt = new Date().toISOString()
    snapshot.comments.push({ id: uid('cmt'), taskId, authorId: snapshot.session.userId, body, mentionCodes, attachmentName, createdAt })
    task.comments += 1
    if (attachmentName) task.files += 1
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'comment', summary: `commented on ${task.title}`, target: task.title, createdAt })
    for (const code of mentionCodes) {
      const user = snapshot.users.find(item => item.code === code)
      if (user && user.id !== snapshot.session.userId) snapshot.notifications.unshift({ id: uid('not'), userId: user.id, title: 'New mention', detail: `You were mentioned in ${task.title}.`, taskTitle: task.title, read: false, createdAt })
    }
    write(snapshot)
    return clone(snapshot)
  }

  async markNotificationsRead(userId: string): Promise<Notification[]> {
    const snapshot = read()
    snapshot.notifications = snapshot.notifications.map(item => item.userId === userId ? { ...item, read: true } : item)
    write(snapshot)
    return clone(snapshot.notifications)
  }

  async updatePreferences(preferences: UserPreferences) {
    const snapshot = read()
    snapshot.preferences = snapshot.preferences.some(item => item.userId === preferences.userId) ? snapshot.preferences.map(item => item.userId === preferences.userId ? preferences : item) : [...snapshot.preferences, preferences]
    write(snapshot)
    return clone(preferences)
  }

  async inviteMember(email: string, role: WorkspaceRole, projectId?: string) {
    const snapshot = read()
    const createdAt = new Date().toISOString()
    snapshot.invitations.unshift({ id: uid('inv'), workspaceId: snapshot.workspace.id, email, role, projectId, status: 'pending', createdAt })
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'invite_sent', summary: `invited ${email} as ${role}`, target: email, extra: role, createdAt })
    write(snapshot)
    return clone(snapshot)
  }

  async createCalendarEvent(title: string, date: string, color: string) {
    const snapshot = read()
    const createdAt = new Date().toISOString()
    snapshot.calendarEvents.push({ id: uid('evt'), workspaceId: snapshot.workspace.id, title, date, color })
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'event_created', summary: `scheduled ${title} for ${date}`, target: title, extra: date, createdAt })
    write(snapshot)
    return clone(snapshot)
  }

  async saveProject(project: Project) {
    const snapshot = read()
    const index = snapshot.projects.findIndex(item => item.id === project.id)
    if (index >= 0) snapshot.projects[index] = project
    else {
      snapshot.projects.push(project)
      snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'project_created', summary: `created project ${project.name}`, target: project.name, createdAt: new Date().toISOString() })
    }
    write(snapshot)
    return clone(snapshot)
  }

  async exportSnapshot() {
    return JSON.stringify(read(), null, 2)
  }

  async importSnapshot(serialized: string) {
    const candidate = JSON.parse(serialized) as Partial<WorkspaceSnapshot>
    if (candidate.version !== 2 || !candidate.workspace?.id || !Array.isArray(candidate.tasks) || !Array.isArray(candidate.projects) || !Array.isArray(candidate.users)) throw new Error('Invalid Planora workspace backup')
    const snapshot = normalize(candidate as WorkspaceSnapshot)
    write(snapshot)
    return clone(snapshot)
  }

  async reset() {
    const snapshot = clone(initialSnapshot)
    write(snapshot)
    return snapshot
  }
}

export const workspaceRepository: WorkspaceRepository = new LocalWorkspaceRepository()

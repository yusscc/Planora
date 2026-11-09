import { initialSnapshot } from './seed'
import type { Notification, Session, Task, TaskStatus, UserPreferences, WorkspaceRepository, WorkspaceRole, WorkspaceSnapshot } from './types'

const STORAGE_KEY = 'planora.workspace.v1'

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function read(): WorkspaceSnapshot {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return clone(initialSnapshot)
  try {
    const snapshot = JSON.parse(stored) as Partial<WorkspaceSnapshot> & { version?: number }
    if (snapshot.version === 2) return snapshot as WorkspaceSnapshot
    if (snapshot.version === 1) {
      const defaults = clone(initialSnapshot)
      return { ...defaults, ...snapshot, version: 2, comments: [], activity: [], notifications: defaults.notifications, preferences: defaults.preferences, invitations: [], calendarEvents: defaults.calendarEvents }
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
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'task_updated', summary: `${index >= 0 ? 'updated' : 'created'} ${saved.title}`, createdAt: saved.updatedAt })
    write(snapshot)
    return clone(saved)
  }

  async moveTask(taskId: number, status: TaskStatus, order: number) {
    const snapshot = read()
    const task = snapshot.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Task not found')
    task.status = status
    task.order = order
    task.updatedAt = new Date().toISOString()
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'task_moved', summary: `moved ${task.title} to ${status}`, createdAt: task.updatedAt })
    write(snapshot)
    return clone(task)
  }

  async updateSession(role: WorkspaceRole): Promise<Session> {
    const snapshot = read()
    const membership = snapshot.memberships.find(item => item.role === role)
    if (!membership) throw new Error('No workspace member has this role')
    snapshot.session = { userId: membership.userId, workspaceId: membership.workspaceId, role: membership.role }
    write(snapshot)
    return clone(snapshot.session)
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
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'comment', summary: `commented on ${task.title}`, createdAt })
    for (const code of mentionCodes) {
      const user = snapshot.users.find(item => item.code === code)
      if (user && user.id !== snapshot.session.userId) snapshot.notifications.unshift({ id: uid('not'), userId: user.id, title: 'New mention', detail: `You were mentioned in ${task.title}.`, read: false, createdAt })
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
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'invite_sent', summary: `invited ${email} as ${role}`, createdAt })
    write(snapshot)
    return clone(snapshot)
  }

  async createCalendarEvent(title: string, day: number, color: string) {
    const snapshot = read()
    const createdAt = new Date().toISOString()
    snapshot.calendarEvents.push({ id: uid('evt'), workspaceId: snapshot.workspace.id, title, day, color })
    snapshot.activity.unshift({ id: uid('act'), workspaceId: snapshot.workspace.id, actorId: snapshot.session.userId, kind: 'event_created', summary: `scheduled ${title} for November ${day}`, createdAt })
    write(snapshot)
    return clone(snapshot)
  }

  async exportSnapshot() {
    return JSON.stringify(read(), null, 2)
  }

  async importSnapshot(serialized: string) {
    const candidate = JSON.parse(serialized) as Partial<WorkspaceSnapshot>
    if (candidate.version !== 2 || !candidate.workspace?.id || !Array.isArray(candidate.tasks) || !Array.isArray(candidate.projects) || !Array.isArray(candidate.users)) throw new Error('Invalid Planora workspace backup')
    const snapshot = candidate as WorkspaceSnapshot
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

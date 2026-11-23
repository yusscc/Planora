export type TaskStatus = 'Backlog' | 'In Progress' | 'Review' | 'Completed'
export type TaskPriority = 'Low' | 'Medium' | 'High'
export type WorkspaceRole = 'admin' | 'member' | 'viewer'
export type ActivityKind = 'comment' | 'task_updated' | 'task_moved' | 'invite_sent' | 'event_created' | 'project_created'

export type User = {
  id: string
  code: string
  name: string
  jobTitle: string
  color: string
}

export type Membership = {
  workspaceId: string
  userId: string
  role: WorkspaceRole
}

export type Workspace = {
  id: string
  name: string
  slug: string
}

export type Project = {
  id: string
  workspaceId: string
  name: string
  icon: string
  color: string
  description?: string
  /** ISO day, YYYY-MM-DD */
  due: string
  memberCodes: string[]
}

export type ChecklistItem = { id: string; text: string; done: boolean }

export type Task = {
  id: number
  workspaceId: string
  projectId: string
  title: string
  project: string
  status: TaskStatus
  priority: TaskPriority
  /** ISO day, YYYY-MM-DD */
  due: string
  assignees: string[]
  comments: number
  files: number
  description: string
  order: number
  updatedAt: string
  /** Small to-do steps inside a task (subtasks). */
  checklist?: ChecklistItem[]
}

export type Session = {
  userId: string
  workspaceId: string
  role: WorkspaceRole
}

export type TaskComment = {
  id: string
  taskId: number
  authorId: string
  body: string
  mentionCodes: string[]
  attachmentName?: string
  createdAt: string
}

export type ActivityEvent = {
  id: string
  workspaceId: string
  actorId: string
  kind: ActivityKind
  summary: string
  /** Untranslated subject (task title, email, event name) so the feed can be rendered in any language. */
  target?: string
  /** Status, role, ISO date or 'created' | 'updated', depending on kind. */
  extra?: string
  createdAt: string
}

export type Notification = {
  id: string
  userId: string
  title: string
  detail: string
  /** Set for mention notifications so they can be translated. */
  taskTitle?: string
  read: boolean
  createdAt: string
}

export type UserPreferences = {
  userId: string
  taskUpdates: boolean
  mentions: boolean
  weeklyDigest: boolean
}

export type Invitation = {
  id: string
  workspaceId: string
  email: string
  role: WorkspaceRole
  projectId?: string
  status: 'pending' | 'accepted'
  createdAt: string
}

export type CalendarEvent = {
  id: string
  workspaceId: string
  title: string
  /** ISO day, YYYY-MM-DD */
  date: string
  color: string
  taskId?: number
}

export type WorkspaceSnapshot = {
  version: 2
  workspace: Workspace
  users: User[]
  memberships: Membership[]
  projects: Project[]
  tasks: Task[]
  session: Session
  comments: TaskComment[]
  activity: ActivityEvent[]
  notifications: Notification[]
  preferences: UserPreferences[]
  invitations: Invitation[]
  calendarEvents: CalendarEvent[]
}

export interface WorkspaceRepository {
  getSnapshot(): Promise<WorkspaceSnapshot>
  saveTask(task: Task): Promise<Task>
  deleteTask(taskId: number): Promise<WorkspaceSnapshot>
  moveTask(taskId: number, status: TaskStatus, order: number): Promise<Task>
  updateSession(role: WorkspaceRole): Promise<Session>
  /** Signs a workspace member in; their membership decides the role. */
  startSession(userId: string): Promise<WorkspaceSnapshot>
  /** Creates or updates a person; a new person joins with `role`. */
  saveUser(user: User, role?: WorkspaceRole): Promise<WorkspaceSnapshot>
  addComment(taskId: number, body: string, attachmentName?: string): Promise<WorkspaceSnapshot>
  markNotificationsRead(userId: string): Promise<Notification[]>
  updatePreferences(preferences: UserPreferences): Promise<UserPreferences>
  inviteMember(email: string, role: WorkspaceRole, projectId?: string): Promise<WorkspaceSnapshot>
  createCalendarEvent(title: string, date: string, color: string): Promise<WorkspaceSnapshot>
  saveProject(project: Project): Promise<WorkspaceSnapshot>
  exportSnapshot(): Promise<string>
  importSnapshot(serialized: string): Promise<WorkspaceSnapshot>
  reset(): Promise<WorkspaceSnapshot>
}

export type TaskStatus = 'Backlog' | 'In Progress' | 'Review' | 'Completed'
export type TaskPriority = 'Low' | 'Medium' | 'High'
export type WorkspaceRole = 'admin' | 'member' | 'viewer'
export type ActivityKind = 'comment' | 'task_updated' | 'task_moved' | 'invite_sent' | 'event_created'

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
  progress: number
  taskCount: number
  due: string
  memberCodes: string[]
}

export type Task = {
  id: number
  workspaceId: string
  projectId: string
  title: string
  project: string
  status: TaskStatus
  priority: TaskPriority
  due: string
  assignees: string[]
  comments: number
  files: number
  description: string
  order: number
  updatedAt: string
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
  createdAt: string
}

export type Notification = {
  id: string
  userId: string
  title: string
  detail: string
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
  day: number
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
  moveTask(taskId: number, status: TaskStatus, order: number): Promise<Task>
  updateSession(role: WorkspaceRole): Promise<Session>
  addComment(taskId: number, body: string, attachmentName?: string): Promise<WorkspaceSnapshot>
  markNotificationsRead(userId: string): Promise<Notification[]>
  updatePreferences(preferences: UserPreferences): Promise<UserPreferences>
  inviteMember(email: string, role: WorkspaceRole, projectId?: string): Promise<WorkspaceSnapshot>
  createCalendarEvent(title: string, day: number, color: string): Promise<WorkspaceSnapshot>
  exportSnapshot(): Promise<string>
  importSnapshot(serialized: string): Promise<WorkspaceSnapshot>
  reset(): Promise<WorkspaceSnapshot>
}

export type TaskStatus = 'Backlog' | 'In Progress' | 'Review' | 'Completed'
export type TaskPriority = 'Low' | 'Medium' | 'High'
export type WorkspaceRole = 'admin' | 'member' | 'viewer'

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

export type WorkspaceSnapshot = {
  version: 1
  workspace: Workspace
  users: User[]
  memberships: Membership[]
  projects: Project[]
  tasks: Task[]
  session: Session
}

export interface WorkspaceRepository {
  getSnapshot(): Promise<WorkspaceSnapshot>
  saveTask(task: Task): Promise<Task>
  moveTask(taskId: number, status: TaskStatus, order: number): Promise<Task>
  updateSession(role: WorkspaceRole): Promise<Session>
  reset(): Promise<WorkspaceSnapshot>
}

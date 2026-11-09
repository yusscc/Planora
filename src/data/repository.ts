import { initialSnapshot } from './seed'
import type { Session, Task, TaskStatus, WorkspaceRepository, WorkspaceRole, WorkspaceSnapshot } from './types'

const STORAGE_KEY = 'planora.workspace.v1'

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function read(): WorkspaceSnapshot {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return clone(initialSnapshot)
  try {
    const snapshot = JSON.parse(stored) as WorkspaceSnapshot
    return snapshot.version === 1 ? snapshot : clone(initialSnapshot)
  } catch {
    return clone(initialSnapshot)
  }
}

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

  async reset() {
    const snapshot = clone(initialSnapshot)
    write(snapshot)
    return snapshot
  }
}

export const workspaceRepository: WorkspaceRepository = new LocalWorkspaceRepository()

import { useCallback, useEffect, useMemo, useState } from 'react'
import { workspaceRepository } from './repository'
import type { Task, TaskStatus, WorkspaceRole, WorkspaceSnapshot } from './types'

const permissions = {
  admin: { manageTasks: true, manageMembers: true, exportReports: true },
  member: { manageTasks: true, manageMembers: false, exportReports: true },
  viewer: { manageTasks: false, manageMembers: false, exportReports: false },
} satisfies Record<WorkspaceRole, Record<string, boolean>>

export function useWorkspace() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { workspaceRepository.getSnapshot().then(setSnapshot).catch(() => setError('Workspace data could not be loaded.')) }, [])

  const saveTask = useCallback(async (task: Task) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    const previous = snapshot
    setSnapshot(current => current ? { ...current, tasks: current.tasks.some(item => item.id === task.id) ? current.tasks.map(item => item.id === task.id ? task : item) : [...current.tasks, task] } : current)
    try {
      const saved = await workspaceRepository.saveTask(task)
      setSnapshot(current => current ? { ...current, tasks: current.tasks.map(item => item.id === saved.id ? saved : item) } : current)
    } catch {
      setSnapshot(previous)
      setError('The task could not be saved. Your changes were restored.')
    }
  }, [snapshot])

  const moveTask = useCallback(async (taskId: number, status: TaskStatus) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    const previous = snapshot
    const order = snapshot.tasks.filter(task => task.status === status && task.id !== taskId).length
    setSnapshot(current => current ? { ...current, tasks: current.tasks.map(task => task.id === taskId ? { ...task, status, order } : task) } : current)
    try {
      const saved = await workspaceRepository.moveTask(taskId, status, order)
      setSnapshot(current => current ? { ...current, tasks: current.tasks.map(task => task.id === taskId ? saved : task) } : current)
    } catch {
      setSnapshot(previous)
      setError('The Kanban move could not be saved. The card was returned.')
    }
  }, [snapshot])

  const setRole = useCallback(async (role: WorkspaceRole) => {
    const session = await workspaceRepository.updateSession(role)
    setSnapshot(current => current ? { ...current, session } : current)
  }, [])

  const access = useMemo(() => snapshot ? permissions[snapshot.session.role] : permissions.viewer, [snapshot])
  return { snapshot, error, clearError: () => setError(null), saveTask, moveTask, setRole, access }
}

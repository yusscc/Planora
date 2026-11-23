import { useCallback, useEffect, useMemo, useState } from 'react'
import { workspaceRepository } from './repository'
import type { Project, Task, TaskStatus, User, UserPreferences, WorkspaceRole, WorkspaceSnapshot } from './types'

const permissions = {
  admin: { manageTasks: true, manageMembers: true, exportReports: true },
  member: { manageTasks: true, manageMembers: false, exportReports: true },
  viewer: { manageTasks: false, manageMembers: false, exportReports: false },
} satisfies Record<WorkspaceRole, Record<string, boolean>>

export function useWorkspace() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null)
  // error holds an i18n key (see src/i18n.ts)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { workspaceRepository.getSnapshot().then(setSnapshot).catch(() => setError('error.load')) }, [])

  const saveTask = useCallback(async (task: Task) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    const previous = snapshot
    setSnapshot(current => current ? { ...current, tasks: current.tasks.some(item => item.id === task.id) ? current.tasks.map(item => item.id === task.id ? task : item) : [...current.tasks, task] } : current)
    try {
      const saved = await workspaceRepository.saveTask(task)
      setSnapshot(current => current ? { ...current, tasks: current.tasks.map(item => item.id === saved.id ? saved : item) } : current)
    } catch {
      setSnapshot(previous)
      setError('error.saveTask')
    }
  }, [snapshot])

  const deleteTask = useCallback(async (taskId: number) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    try { setSnapshot(await workspaceRepository.deleteTask(taskId)) }
    catch { setError('error.deleteTask') }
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
      setError('error.moveTask')
    }
  }, [snapshot])

  const setRole = useCallback(async (role: WorkspaceRole) => {
    try {
      const session = await workspaceRepository.updateSession(role)
      setSnapshot(current => current ? { ...current, session } : current)
    } catch { setError('error.role') }
  }, [])

  const addComment = useCallback(async (taskId: number, body: string, attachmentName?: string) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    try { setSnapshot(await workspaceRepository.addComment(taskId, body, attachmentName)) }
    catch { setError('error.comment') }
  }, [snapshot])

  const markNotificationsRead = useCallback(async () => {
    if (!snapshot) return
    const notifications = await workspaceRepository.markNotificationsRead(snapshot.session.userId)
    setSnapshot(current => current ? { ...current, notifications } : current)
  }, [snapshot])

  const updatePreferences = useCallback(async (preferences: UserPreferences) => {
    const saved = await workspaceRepository.updatePreferences(preferences)
    setSnapshot(current => current ? { ...current, preferences: [...current.preferences.filter(item => item.userId !== saved.userId), saved] } : current)
  }, [])

  const inviteMember = useCallback(async (email: string, role: WorkspaceRole, projectId?: string) => {
    if (!snapshot || !permissions[snapshot.session.role].manageMembers) return
    try { setSnapshot(await workspaceRepository.inviteMember(email, role, projectId)) }
    catch { setError('error.invite') }
  }, [snapshot])

  const createCalendarEvent = useCallback(async (title: string, date: string, color: string) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    try { setSnapshot(await workspaceRepository.createCalendarEvent(title, date, color)) }
    catch { setError('error.event') }
  }, [snapshot])

  const saveProject = useCallback(async (project: Project) => {
    if (!snapshot || !permissions[snapshot.session.role].manageTasks) return
    try { setSnapshot(await workspaceRepository.saveProject(project)) }
    catch { setError('error.project') }
  }, [snapshot])

  // Throws, so the sign-in form can show the failure itself.
  const startSession = useCallback(async (userId: string) => { setSnapshot(await workspaceRepository.startSession(userId)) }, [])

  const saveUser = useCallback(async (user: User, role?: WorkspaceRole) => {
    try { setSnapshot(await workspaceRepository.saveUser(user, role)); return true }
    catch { setError('error.account'); return false }
  }, [])

  const exportWorkspace = useCallback(() => workspaceRepository.exportSnapshot(), [])

  const importWorkspace = useCallback(async (serialized: string) => {
    try { setSnapshot(await workspaceRepository.importSnapshot(serialized)) }
    catch { setError('error.import') }
  }, [])

  const access = useMemo(() => snapshot ? permissions[snapshot.session.role] : permissions.viewer, [snapshot])
  return { snapshot, error, clearError: () => setError(null), saveTask, deleteTask, moveTask, setRole, addComment, markNotificationsRead, updatePreferences, inviteMember, createCalendarEvent, saveProject, startSession, saveUser, exportWorkspace, importWorkspace, access }
}

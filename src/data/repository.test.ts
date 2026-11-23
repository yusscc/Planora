import { beforeEach, describe, expect, it } from 'vitest'
import { initialSnapshot } from './seed'
import { workspaceRepository } from './repository'

describe('workspace repository', () => {
  beforeEach(() => localStorage.clear())

  it('deletes a task together with its comments', async () => {
    const snapshot = await workspaceRepository.getSnapshot()
    const task = snapshot.tasks.find(item => snapshot.comments.some(comment => comment.taskId === item.id))!

    const result = await workspaceRepository.deleteTask(task.id)

    expect(result.tasks.some(item => item.id === task.id)).toBe(false)
    expect(result.comments.some(item => item.taskId === task.id)).toBe(false)
    expect(result.activity[0]).toMatchObject({ extra: 'deleted', target: task.title })
    await expect(workspaceRepository.deleteTask(task.id)).rejects.toThrow()
  })

  it('moves a workspace saved with the old demo person (Leyla) over to Yusif', async () => {
    const old = JSON.stringify(initialSnapshot).replaceAll('usr_yusif', 'usr_leyla').replaceAll('"YA"', '"LN"').replaceAll('Yusif Alizada', 'Leyla Nabiyeva')
    localStorage.setItem('planora.workspace.v1', old)

    const snapshot = await workspaceRepository.getSnapshot()

    expect(snapshot.session.userId).toBe('usr_yusif')
    expect(snapshot.users.find(user => user.id === 'usr_yusif')).toMatchObject({ code: 'YA', name: 'Yusif Alizada' })
    expect(JSON.stringify(snapshot)).not.toMatch(/leyla|"LN"/i)
  })

  it('adds a person and signs them in with their membership role', async () => {
    await workspaceRepository.saveUser({ id: 'usr_new', code: 'AQ', name: 'Aysel Quliyeva', jobTitle: 'Designer', color: '#1d4ed8' }, 'admin')
    const snapshot = await workspaceRepository.startSession('usr_new')
    expect(snapshot.session).toMatchObject({ userId: 'usr_new', role: 'admin' })
    expect(snapshot.preferences.some(item => item.userId === 'usr_new')).toBe(true)
    await expect(workspaceRepository.saveUser({ id: 'usr_dup', code: 'AQ', name: 'X', jobTitle: '', color: '#000' })).rejects.toThrow()
    await expect(workspaceRepository.startSession('usr_missing')).rejects.toThrow()
    expect((await workspaceRepository.updateSession('viewer')).userId).toBe('usr_new')
  })

  it('persists task edits and Kanban movement', async () => {
    const snapshot = await workspaceRepository.getSnapshot()
    const task = { ...snapshot.tasks[0], title: 'Validated onboarding research' }

    await workspaceRepository.saveTask(task)
    await workspaceRepository.moveTask(task.id, 'Review', 2)

    const saved = await workspaceRepository.getSnapshot()
    expect(saved.tasks.find(item => item.id === task.id)).toMatchObject({ title: task.title, status: 'Review', order: 2 })
    expect(saved.activity[0].summary).toContain('Review')
  })

  it('creates mention notifications and attachment metadata', async () => {
    const snapshot = await workspaceRepository.getSnapshot()
    const task = snapshot.tasks[0]

    const result = await workspaceRepository.addComment(task.id, 'Please review this @AM', 'research.pdf')

    expect(result.comments.at(-1)).toMatchObject({ taskId: task.id, mentionCodes: ['AM'], attachmentName: 'research.pdf' })
    expect(result.notifications.some(item => item.userId === 'usr_aylin' && !item.read)).toBe(true)
    expect(result.tasks.find(item => item.id === task.id)?.files).toBe(task.files + 1)
  })

  it('migrates version 1 snapshots without losing tasks', async () => {
    const legacy = { ...initialSnapshot, version: 1 }
    delete (legacy as Partial<typeof initialSnapshot>).comments
    delete (legacy as Partial<typeof initialSnapshot>).activity
    localStorage.setItem('planora.workspace.v1', JSON.stringify(legacy))

    const migrated = await workspaceRepository.getSnapshot()

    expect(migrated.version).toBe(2)
    expect(migrated.tasks).toHaveLength(initialSnapshot.tasks.length)
    expect(migrated.comments).toEqual([])
  })

  it('converts legacy text due dates and November event days', async () => {
    const legacy = JSON.parse(JSON.stringify(initialSnapshot))
    legacy.tasks[0].due = 'Nov 14'
    legacy.calendarEvents = [{ id: 'evt_old', workspaceId: 'ws_planora', title: 'Old', day: 7, color: '#000' }]
    localStorage.setItem('planora.workspace.v1', JSON.stringify(legacy))

    const migrated = await workspaceRepository.getSnapshot()

    expect(migrated.tasks[0].due).toBe('2026-11-14')
    expect(migrated.calendarEvents[0].date).toBe('2026-11-07')
  })

  it('creates a project and records the activity', async () => {
    const result = await workspaceRepository.saveProject({ id: 'prj_new', workspaceId: 'ws_planora', name: 'Docs Portal', icon: 'DP', color: '#000000', due: '2026-12-01', memberCodes: ['YA'] })
    expect(result.projects.at(-1)?.name).toBe('Docs Portal')
    expect(result.activity[0]).toMatchObject({ kind: 'project_created', target: 'Docs Portal' })
  })

  it('exports and restores a validated workspace backup', async () => {
    const original = await workspaceRepository.getSnapshot()
    const serialized = await workspaceRepository.exportSnapshot()
    await workspaceRepository.saveTask({ ...original.tasks[0], title: 'Temporary title' })

    const restored = await workspaceRepository.importSnapshot(serialized)

    expect(restored.tasks[0].title).toBe(original.tasks[0].title)
    await expect(workspaceRepository.importSnapshot('{"version":2}')).rejects.toThrow('Invalid Planora workspace backup')
  })
})

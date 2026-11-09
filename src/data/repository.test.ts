import { beforeEach, describe, expect, it } from 'vitest'
import { initialSnapshot } from './seed'
import { workspaceRepository } from './repository'

describe('workspace repository', () => {
  beforeEach(() => localStorage.clear())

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

  it('exports and restores a validated workspace backup', async () => {
    const original = await workspaceRepository.getSnapshot()
    const serialized = await workspaceRepository.exportSnapshot()
    await workspaceRepository.saveTask({ ...original.tasks[0], title: 'Temporary title' })

    const restored = await workspaceRepository.importSnapshot(serialized)

    expect(restored.tasks[0].title).toBe(original.tasks[0].title)
    await expect(workspaceRepository.importSnapshot('{"version":2}')).rejects.toThrow('Invalid Planora workspace backup')
  })
})

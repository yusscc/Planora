import { describe, expect, it } from 'vitest'
import { addDays, legacyDate, monthGrid, todayISO } from './dates'

describe('dates', () => {
  it('builds a Monday-first month grid that starts November 2026 on Sunday', () => {
    const grid = monthGrid('2026-11')
    expect(grid[0]).toBe('2026-10-26')
    expect(grid.indexOf('2026-11-01')).toBe(6)
    expect(grid.indexOf('2026-11-09') % 7).toBe(0)
    expect(grid).toHaveLength(42)
    expect(grid.at(-1)).toBe('2026-12-06')
  })

  it('adds days across month boundaries', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('converts legacy text due dates', () => {
    expect(legacyDate('Nov 14')).toBe('2026-11-14')
    expect(legacyDate('Dec 03')).toBe('2026-12-03')
    expect(legacyDate('2026-05-01')).toBe('2026-05-01')
    expect(legacyDate('Today')).toBe(todayISO())
  })
})

import { describe, expect, it } from 'vitest'
import { captureDiagnostic } from './observability'

describe('local diagnostics', () => {
  it('keeps a bounded diagnostic history without storing unlimited errors', () => {
    for (let index = 0; index < 30; index += 1) captureDiagnostic('error', `failure ${index}`, 'test')
    const events = JSON.parse(localStorage.getItem('planora.diagnostics.v1') ?? '[]') as unknown[]
    expect(events).toHaveLength(25)
  })
})

import { describe, expect, it } from 'vitest'
import { sampleWorkflow } from '@/workflow/sample'
import { hasAnyEvent, validateJobId, wouldCreateCycle } from '@/workflow/validation'

describe('validateJobId', () => {
  it('accepts valid job ids', () => {
    for (const id of ['build', '_x', 'a-b_1']) {
      expect(validateJobId(id, [])).toBeNull()
    }
  })

  it('rejects invalid job ids', () => {
    for (const id of ['', '1abc', 'a b', 'a.b', '$trigger']) {
      expect(validateJobId(id, [])).not.toBeNull()
    }
  })

  it('rejects duplicate ids', () => {
    expect(validateJobId('lint', ['lint'])).toMatch(/already/i)
  })
})

describe('wouldCreateCycle', () => {
  it('detects a direct cycle', () => {
    const { jobs } = sampleWorkflow()
    expect(wouldCreateCycle(jobs, 'lint', 'build')).toBe(true)
  })

  it('detects self-dependency', () => {
    expect(wouldCreateCycle(sampleWorkflow().jobs, 'lint', 'lint')).toBe(true)
  })

  it('allows a non-cyclic edge', () => {
    expect(wouldCreateCycle(sampleWorkflow().jobs, 'test', 'lint')).toBe(false)
  })
})

describe('hasAnyEvent', () => {
  it('is false for an empty trigger', () => {
    expect(hasAnyEvent({})).toBe(false)
  })

  it('is true when push is configured, even without filters', () => {
    expect(hasAnyEvent({ push: {} })).toBe(true)
  })

  it('is false for an empty schedule list', () => {
    expect(hasAnyEvent({ schedule: [] })).toBe(false)
  })

  it('is false when workflowDispatch is explicitly off', () => {
    expect(hasAnyEvent({ workflowDispatch: false })).toBe(false)
  })
})

describe('sampleWorkflow', () => {
  it('is internally consistent', () => {
    const d = sampleWorkflow()
    for (const [id, j] of Object.entries(d.jobs)) {
      expect(d.layout[id]).toBeDefined()
      expect(j.steps.length).toBeGreaterThan(0)
      j.needs.forEach((n) => expect(d.jobs[n]).toBeDefined())
    }
  })
})

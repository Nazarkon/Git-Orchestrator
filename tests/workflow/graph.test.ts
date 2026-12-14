import { describe, expect, it } from 'vitest'
import {
  addDependency,
  addJob,
  addStep,
  moveNode,
  moveStep,
  removeDependency,
  removeJob,
  removeStep,
  renameJob,
  setStepKind,
  setTrigger,
  updateJob,
  updateStep,
} from '@/workflow/graph'
import { sampleWorkflow } from '@/workflow/sample'
import type { OpResult, WorkflowDoc } from '@/workflow/types'

function expectOk(result: OpResult): WorkflowDoc {
  if (!result.ok) throw new Error(`expected ok, got error: ${result.error}`)
  return result.doc
}

describe('addJob', () => {
  it('generates unique ids, a default step and a layout entry', () => {
    const first = addJob(sampleWorkflow())
    const second = addJob(first.doc)
    expect(first.id).toBe('job_1')
    expect(second.id).toBe('job_2')
    const job = second.doc.jobs.job_2
    expect(job.runsOn).toBe('ubuntu-latest')
    expect(job.needs).toEqual([])
    expect(job.steps).toHaveLength(1)
    expect(job.steps[0]).toMatchObject({ kind: 'run', run: 'echo "Hello"' })
    expect(second.doc.layout.job_2).toBeDefined()
  })

  it('places the new job to the right of the existing layout by default', () => {
    const { doc, id } = addJob(sampleWorkflow())
    expect(doc.layout[id]).toEqual({ x: 900, y: 150 })
  })

  it('uses the given position', () => {
    const { doc, id } = addJob(sampleWorkflow(), { x: 5, y: 6 })
    expect(doc.layout[id]).toEqual({ x: 5, y: 6 })
  })

  it('fills the first free id', () => {
    const { doc } = addJob(sampleWorkflow())
    const without = removeJob(doc, 'job_1')
    expect(addJob(without).id).toBe('job_1')
  })
})

describe('removeJob', () => {
  it('strips the job from needs and layout', () => {
    const doc = removeJob(sampleWorkflow(), 'lint')
    expect(doc.jobs.build.needs).toEqual(['test'])
    expect(doc.jobs.lint).toBeUndefined()
    expect(doc.layout.lint).toBeUndefined()
  })
})

describe('renameJob', () => {
  it('rewrites needs and layout and keeps key order', () => {
    const doc = expectOk(renameJob(sampleWorkflow(), 'lint', 'check'))
    expect(Object.keys(doc.jobs)).toEqual(['check', 'test', 'build'])
    expect(doc.jobs.build.needs).toContain('check')
    expect(doc.jobs.build.needs).not.toContain('lint')
    expect(doc.layout.check).toEqual({ x: 300, y: 50 })
    expect(doc.layout.lint).toBeUndefined()
  })

  it('rejects invalid or duplicate ids without changes', () => {
    const before = sampleWorkflow()
    for (const id of ['1x', 'test']) {
      const result = renameJob(before, 'lint', id)
      expect(result.ok).toBe(false)
    }
    expect(Object.keys(before.jobs)).toEqual(['lint', 'test', 'build'])
  })

  it('treats renaming to the same id as a no-op', () => {
    const before = sampleWorkflow()
    expect(expectOk(renameJob(before, 'lint', 'lint'))).toEqual(before)
  })
})

describe('updateJob', () => {
  it('patches name, runsOn and env only', () => {
    const doc = updateJob(sampleWorkflow(), 'lint', { name: 'Lint', runsOn: 'macos-latest' })
    expect(doc.jobs.lint).toMatchObject({ name: 'Lint', runsOn: 'macos-latest' })
    expect(doc.jobs.lint.steps).toHaveLength(4)
  })
})

describe('steps', () => {
  it('addStep appends a step of the requested kind', () => {
    const { doc, stepId } = addStep(sampleWorkflow(), 'lint', 'uses')
    const steps = doc.jobs.lint.steps
    expect(steps).toHaveLength(5)
    expect(steps[4]).toMatchObject({ id: stepId, kind: 'uses', uses: '' })
  })

  it('setStepKind switches run to uses cleanly', () => {
    const base = sampleWorkflow()
    const step = base.jobs.lint.steps[2]
    const named = updateStep(base, 'lint', step.id, { name: 'Install', shell: 'bash' })
    const doc = setStepKind(named, 'lint', step.id, 'uses')
    const result = doc.jobs.lint.steps[2]
    expect(result.kind).toBe('uses')
    expect(result).toMatchObject({ uses: '', name: 'Install' })
    expect(result).not.toHaveProperty('run')
    expect(result).not.toHaveProperty('shell')
  })

  it('updateStep ignores fields of the other kind', () => {
    const base = sampleWorkflow()
    const step = base.jobs.lint.steps[2]
    const doc = updateStep(base, 'lint', step.id, { uses: 'x' })
    expect(doc.jobs.lint.steps[2]).not.toHaveProperty('uses')
  })

  it('removeStep removes a step', () => {
    const base = sampleWorkflow()
    const doc = expectOk(removeStep(base, 'lint', base.jobs.lint.steps[0].id))
    expect(doc.jobs.lint.steps).toHaveLength(3)
  })

  it('removeStep refuses the last step', () => {
    const { doc, id } = addJob(sampleWorkflow())
    const result = removeStep(doc, id, doc.jobs[id].steps[0].id)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/at least one step/i)
  })

  it('moveStep reorders', () => {
    const base = sampleWorkflow()
    const [a, b, c] = base.jobs.lint.steps.map((s) => s.id)
    const doc = moveStep(base, 'lint', 0, 2)
    expect(doc.jobs.lint.steps.slice(0, 3).map((s) => s.id)).toEqual([b, c, a])
  })

  it('moveStep ignores out-of-range indexes', () => {
    const base = sampleWorkflow()
    expect(moveStep(base, 'lint', 0, 9)).toEqual(base)
    expect(moveStep(base, 'lint', -1, 0)).toEqual(base)
  })
})

describe('dependencies', () => {
  it('blocks cycles', () => {
    const result = addDependency(sampleWorkflow(), 'lint', 'build')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/cycle/i)
  })

  it('blocks self edges', () => {
    expect(addDependency(sampleWorkflow(), 'lint', 'lint').ok).toBe(false)
  })

  it('rejects unknown jobs', () => {
    const result = addDependency(sampleWorkflow(), 'lint', 'nope')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('Unknown job')
  })

  it('is idempotent', () => {
    const doc = expectOk(addDependency(sampleWorkflow(), 'build', 'lint'))
    expect(doc.jobs.build.needs).toHaveLength(2)
  })

  it('adds a new dependency', () => {
    const doc = expectOk(addDependency(sampleWorkflow(), 'test', 'lint'))
    expect(doc.jobs.test.needs).toEqual(['lint'])
  })

  it('removeDependency removes the edge', () => {
    const doc = removeDependency(sampleWorkflow(), 'build', 'lint')
    expect(doc.jobs.build.needs).toEqual(['test'])
  })
})

describe('setTrigger', () => {
  it('refuses a trigger with no events', () => {
    expect(setTrigger(sampleWorkflow(), {}).ok).toBe(false)
    expect(setTrigger(sampleWorkflow(), { schedule: [{ cron: ' ' }] }).ok).toBe(false)
  })

  it('drops blank cron entries but keeps the rest', () => {
    const doc = expectOk(
      setTrigger(sampleWorkflow(), { schedule: [{ cron: ' ' }, { cron: '0 0 * * *' }] }),
    )
    expect(doc.trigger.schedule).toEqual([{ cron: '0 0 * * *' }])
  })
})

describe('moveNode', () => {
  it('updates the layout position', () => {
    const doc = moveNode(sampleWorkflow(), 'lint', { x: 1, y: 2 })
    expect(doc.layout.lint).toEqual({ x: 1, y: 2 })
  })
})

describe('purity', () => {
  it('operations do not mutate the input', () => {
    const base = sampleWorkflow()
    const snapshot = structuredClone(base)
    removeJob(base, 'lint')
    renameJob(base, 'lint', 'check')
    addJob(base)
    addDependency(base, 'test', 'lint')
    setStepKind(base, 'lint', base.jobs.lint.steps[0].id, 'run')
    expect(base).toEqual(snapshot)
  })
})

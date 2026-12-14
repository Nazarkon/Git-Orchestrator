import { describe, expect, it } from 'vitest'
import { sampleWorkflow } from '@/workflow/sample'
import { toFlowEdges, toFlowNodes } from '@/workflow/selectors'

describe('flow selectors', () => {
  it('derives trigger edges only for jobs without needs', () => {
    const ids = toFlowEdges(sampleWorkflow()).map((e) => e.id)
    expect(ids).toContain('$trigger->lint')
    expect(ids).toContain('$trigger->test')
    expect(ids).not.toContain('$trigger->build')
  })

  it('creates deletable needs edges from dependency to job', () => {
    const edge = toFlowEdges(sampleWorkflow()).find((e) => e.id === 'lint->build')
    expect(edge).toMatchObject({ source: 'lint', target: 'build', deletable: true })
  })

  it('marks trigger edges as derived and not deletable', () => {
    const edge = toFlowEdges(sampleWorkflow()).find((e) => e.id === '$trigger->lint')
    expect(edge).toMatchObject({ deletable: false, data: { derived: true } })
  })

  it('makes the trigger node not deletable', () => {
    const [trigger] = toFlowNodes(sampleWorkflow(), null)
    expect(trigger).toMatchObject({ id: '$trigger', type: 'trigger', deletable: false })
  })

  it('places job nodes at their layout position with their data', () => {
    const doc = sampleWorkflow()
    const node = toFlowNodes(doc, null).find((n) => n.id === 'lint')
    expect(node).toMatchObject({ type: 'job', position: { x: 300, y: 50 } })
    expect(node?.data).toEqual({ jobId: 'lint', job: doc.jobs.lint })
  })

  it('marks only the selected node', () => {
    const selected = toFlowNodes(sampleWorkflow(), 'lint').filter((n) => n.selected)
    expect(selected.map((n) => n.id)).toEqual(['lint'])
  })

  it('falls back to the origin for a node with no layout entry', () => {
    const doc = { ...sampleWorkflow(), layout: {} }
    expect(toFlowNodes(doc, null)[0].position).toEqual({ x: 0, y: 0 })
  })
})

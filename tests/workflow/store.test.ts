import { renderHook, act } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { sampleWorkflow } from '@/workflow/sample'
import { useFlowGraph } from '@/workflow/selectors'
import { getDoc, useWorkflowStore } from '@/workflow/useWorkflowStore'

const state = () => useWorkflowStore.getState()

beforeEach(() => {
  useWorkflowStore.setState({ ...sampleWorkflow(), selectedNodeId: null, selectedStepId: null })
})

describe('workflow store', () => {
  it('selects the new job after addJob', () => {
    const id = state().addJob()
    expect(state().jobs[id]).toBeDefined()
    expect(state().selectedNodeId).toBe(id)
  })

  it('clears the selection when the selected job is removed', () => {
    state().select('lint', state().jobs.lint.steps[0].id)
    state().removeJob('lint')
    expect(state().selectedNodeId).toBeNull()
    expect(state().selectedStepId).toBeNull()
  })

  it('keeps the selection when another job is removed', () => {
    state().select('test')
    state().removeJob('lint')
    expect(state().selectedNodeId).toBe('test')
  })

  it('moves the selection to the new id on rename', () => {
    const stepId = state().jobs.lint.steps[0].id
    state().select('lint', stepId)
    expect(state().renameJob('lint', 'check')).toEqual({ ok: true })
    expect(state().selectedNodeId).toBe('check')
    expect(state().selectedStepId).toBe(stepId)
  })

  it('returns an error and keeps the old id on an invalid rename', () => {
    const result = state().renameJob('lint', '1abc')
    expect(result.ok).toBe(false)
    expect(state().jobs.lint).toBeDefined()
  })

  it('returns the cycle error and leaves the jobs unchanged', () => {
    const jobs = state().jobs
    expect(state().addDependency('lint', 'build')).toEqual({
      ok: false,
      error: 'This would create a cycle',
    })
    expect(state().jobs).toBe(jobs)
  })

  it('refuses to remove the last step', () => {
    const id = state().addJob()
    const result = state().removeStep(id, state().jobs[id].steps[0].id)
    expect(result).toEqual({ ok: false, error: 'A job needs at least one step' })
    expect(state().jobs[id].steps).toHaveLength(1)
  })

  it('clears the step selection when the selected step is removed', () => {
    const stepId = state().jobs.lint.steps[0].id
    state().select('lint', stepId)
    state().removeStep('lint', stepId)
    expect(state().selectedNodeId).toBe('lint')
    expect(state().selectedStepId).toBeNull()
  })

  it('refuses a trigger with no events', () => {
    const trigger = state().trigger
    expect(state().setTrigger({}).ok).toBe(false)
    expect(state().trigger).toBe(trigger)
  })

  it('applies step, job, name and position edits', () => {
    const stepId = state().addStep('lint', 'run')
    state().updateStep('lint', stepId, { run: 'ls' })
    state().moveStep('lint', 4, 0)
    state().updateJob('lint', { runsOn: 'macos-latest' })
    state().setName('Release')
    state().moveNode('lint', { x: 1, y: 2 })
    state().removeDependency('build', 'lint')
    expect(state().jobs.lint.steps[0]).toMatchObject({ id: stepId, run: 'ls' })
    expect(state().jobs.lint.runsOn).toBe('macos-latest')
    expect(state().name).toBe('Release')
    expect(state().layout.lint).toEqual({ x: 1, y: 2 })
    expect(state().jobs.build.needs).toEqual(['test'])
    state().setStepKind('lint', stepId, 'uses')
    expect(state().jobs.lint.steps[0].kind).toBe('uses')
  })

  it('restores the sample and clears the selection on reset', () => {
    state().select(state().addJob())
    state().resetToSample()
    expect(Object.keys(state().jobs)).toEqual(['lint', 'test', 'build'])
    expect(state().selectedNodeId).toBeNull()
  })

  it('picks only the document fields in getDoc', () => {
    expect(Object.keys(getDoc(state()))).toEqual(['name', 'trigger', 'jobs', 'layout'])
  })
})

describe('useFlowGraph', () => {
  it('keeps the same arrays until the graph changes', () => {
    const { result, rerender } = renderHook(() => useFlowGraph())
    const first = result.current
    rerender()
    expect(result.current.nodes).toBe(first.nodes)
    expect(result.current.edges).toBe(first.edges)
    act(() => {
      state().addJob()
    })
    expect(result.current.nodes).toHaveLength(first.nodes.length + 1)
  })
})

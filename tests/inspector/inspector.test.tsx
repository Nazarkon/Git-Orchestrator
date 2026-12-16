import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PropertyInspector } from '@/inspector/PropertyInspector'
import type { RunStep, UsesStep } from '@/workflow/types'
import { TRIGGER_NODE_ID } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'

const state = () => useWorkflowStore.getState()
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
// An input with a datalist is exposed as a combobox.
const runsOn = () => screen.getByRole('combobox', { name: 'runs-on' })
const button = (name: string) => screen.getByRole('button', { name })
const event = (name: string) => screen.getByRole('checkbox', { name })

/** Selects before rendering, or re-renders when already mounted. */
function open(nodeId: string | null, stepId?: string) {
  act(() => state().select(nodeId, stepId))
  return render(<PropertyInspector />)
}

/** Opens the first step of the given kind in `lint`. */
function openStep(kind: 'run' | 'uses') {
  const step = state().jobs.lint.steps.find((s) => s.kind === kind)!
  open('lint', step.id)
  return () => state().jobs.lint.steps.find((s) => s.id === step.id)!
}

beforeEach(() => state().resetToSample())
afterEach(cleanup)

describe('workflow', () => {
  it('edits the workflow name when nothing is selected', async () => {
    open(null)
    await userEvent.clear(field('Workflow name'))
    await userEvent.type(field('Workflow name'), 'Release')
    expect(state().name).toBe('Release')
  })
})

describe('job', () => {
  it('editing runs-on updates the store immediately', async () => {
    open('lint')
    await userEvent.clear(runsOn())
    await userEvent.type(runsOn(), 'macos-latest')
    expect(state().jobs.lint.runsOn).toBe('macos-latest')
  })

  it('clearing the display name removes it', async () => {
    open('lint')
    await userEvent.type(field('Name'), 'Lint')
    expect(state().jobs.lint.name).toBe('Lint')
    await userEvent.clear(field('Name'))
    expect(state().jobs.lint.name).toBeUndefined()
  })

  it('invalid job id shows error and is not committed', async () => {
    open('lint')
    await userEvent.clear(field('Job id'))
    await userEvent.type(field('Job id'), '1abc')
    await userEvent.tab()
    expect(screen.getByRole('alert')).toHaveTextContent('Job id must start with')
    expect(state().jobs.lint).toBeDefined()
    expect(state().jobs.build.needs).toContain('lint')
  })

  it('shows empty and duplicate id errors while typing', async () => {
    open('lint')
    await userEvent.clear(field('Job id'))
    expect(screen.getByRole('alert')).toHaveTextContent('Job id is required.')
    await userEvent.type(field('Job id'), 'test')
    expect(screen.getByRole('alert')).toHaveTextContent('already exists')
    expect(state().jobs.build.needs).toContain('lint')
  })

  it('valid rename commits on blur and rewrites needs', async () => {
    open('lint')
    await userEvent.clear(field('Job id'))
    await userEvent.type(field('Job id'), 'check')
    expect(state().jobs.lint).toBeDefined()
    await userEvent.tab()
    expect(state().jobs.build.needs).toContain('check')
    expect(state().selectedNodeId).toBe('check')
    expect(field('Job id')).toHaveValue('check')
  })

  it('commits a rename on Enter and resets the draft on Escape', async () => {
    open('lint')
    await userEvent.clear(field('Job id'))
    await userEvent.type(field('Job id'), '1abc{Escape}')
    expect(field('Job id')).toHaveValue('lint')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await userEvent.type(field('Job id'), '2{Enter}')
    expect(state().jobs.lint2).toBeDefined()
  })

  it('adds run and uses steps', async () => {
    open('lint')
    await userEvent.click(button('Add run step'))
    await userEvent.click(button('Add uses step'))
    expect(
      state()
        .jobs.lint.steps.slice(-2)
        .map((s) => s.kind),
    ).toEqual(['run', 'uses'])
  })

  it('reorders steps and disables moves past either end', async () => {
    open('lint')
    const ids = state().jobs.lint.steps.map((s) => s.id)
    expect(button('Move step 1 up')).toBeDisabled()
    expect(button('Move step 4 down')).toBeDisabled()
    await userEvent.click(button('Move step 1 down'))
    expect(state().jobs.lint.steps[1].id).toBe(ids[0])
    await userEvent.click(button('Move step 2 up'))
    expect(state().jobs.lint.steps.map((s) => s.id)).toEqual(ids)
  })

  it('deletes a step', async () => {
    open('lint')
    await userEvent.click(button('Delete step 1'))
    expect(state().jobs.lint.steps).toHaveLength(3)
  })

  it('delete is disabled for the last step', () => {
    let id = ''
    act(() => {
      id = state().addJob()
    })
    open(id)
    expect(button('Delete step 1')).toBeDisabled()
  })

  it('opens a step from the list and returns to the job', async () => {
    open('lint')
    await userEvent.click(button('npm ci'))
    expect(field('run')).toHaveValue('npm ci')
    await userEvent.click(button('Back to job'))
    expect(field('Job id')).toHaveValue('lint')
  })

  it('removes a dependency chip', async () => {
    open('build')
    await userEvent.click(button('Remove dependency lint'))
    expect(state().jobs.build.needs).toEqual(['test'])
  })

  it('follows the selection to another job', () => {
    open('lint')
    act(() => state().select('test'))
    expect(field('Job id')).toHaveValue('test')
  })
})

describe('step', () => {
  it('editing a run command updates the store', async () => {
    const step = openStep('run')
    await userEvent.clear(field('run'))
    await userEvent.type(field('run'), 'npm i{Enter}npm t')
    expect((step() as RunStep).run).toBe('npm i\nnpm t')
  })

  it('edits shell and working-directory, dropping them when emptied', async () => {
    const step = openStep('run')
    await userEvent.type(field('shell'), 'bash')
    await userEvent.type(field('working-directory'), 'app')
    expect(step()).toMatchObject({ shell: 'bash', workingDirectory: 'app' })
    await userEvent.clear(field('shell'))
    expect((step() as RunStep).shell).toBeUndefined()
  })

  it('switches between run and uses', async () => {
    const step = openStep('run')
    await userEvent.click(button('uses'))
    expect(step().kind).toBe('uses')
    expect(field('uses')).toHaveValue('')
    expect(screen.queryByRole('textbox', { name: 'run' })).not.toBeInTheDocument()
  })

  it('edits the action of a uses step', async () => {
    const step = openStep('uses')
    await userEvent.clear(field('uses'))
    await userEvent.type(field('uses'), 'actions/cache@v4')
    expect((step() as UsesStep).uses).toBe('actions/cache@v4')
  })
})

describe('key/value editor', () => {
  it('adds an env entry and removes the map with its last row', async () => {
    open('lint')
    await userEvent.click(button('Add env entry'))
    await userEvent.type(field('env key 1'), 'CI')
    await userEvent.type(field('env value 1'), 'true')
    expect(state().jobs.lint.env).toEqual({ CI: 'true' })
    await userEvent.click(button('Remove env entry 1'))
    expect(state().jobs.lint.env).toBeUndefined()
  })

  it('does not overwrite an entry with a duplicate key', async () => {
    open('lint')
    act(() => state().updateJob('lint', { env: { A: '1' } }))
    await userEvent.click(button('Add env entry'))
    await userEvent.type(field('env value 2'), '2')
    await userEvent.type(field('env key 2'), 'A')
    expect(screen.getByRole('alert')).toHaveTextContent('Duplicate key')
    expect(state().jobs.lint.env).toEqual({ A: '1' })
    await userEvent.type(field('env key 2'), 'B')
    expect(state().jobs.lint.env).toEqual({ A: '1', AB: '2' })
  })

  it('shows outside changes to the map', () => {
    open('lint')
    act(() => state().updateJob('lint', { env: { A: '1' } }))
    expect(field('env key 1')).toHaveValue('A')
  })
})

describe('trigger', () => {
  it('cannot uncheck the last trigger event', async () => {
    act(() => void state().setTrigger({ push: {} }))
    open(TRIGGER_NODE_ID)
    await userEvent.click(event('push'))
    expect(event('push')).toBeChecked()
    expect(screen.getByRole('alert')).toHaveTextContent('at least one trigger event')
    await userEvent.click(event('workflow_dispatch'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps the comma while typing branches and omits an empty list', async () => {
    open(TRIGGER_NODE_ID)
    await userEvent.type(field('push branches'), ', dev')
    expect(field('push branches')).toHaveValue('main, dev')
    expect(state().trigger.push).toEqual({ branches: ['main', 'dev'] })
    await userEvent.clear(field('push branches'))
    expect(state().trigger.push).toEqual({})
    await userEvent.type(field('pull_request branches'), ',next')
    expect(state().trigger.pullRequest).toEqual({ branches: ['main', 'next'] })
  })

  it('adds a default cron, takes one per line and never stores an empty schedule', async () => {
    open(TRIGGER_NODE_ID)
    await userEvent.click(event('schedule'))
    expect(state().trigger.schedule).toEqual([{ cron: '0 0 * * *' }])
    await userEvent.type(field('cron, one per line'), '{Enter}0 12 * * 1')
    expect(state().trigger.schedule).toEqual([{ cron: '0 0 * * *' }, { cron: '0 12 * * 1' }])
    await userEvent.clear(field('cron, one per line'))
    expect(event('schedule')).toBeChecked()
    expect(screen.getByRole('alert')).toHaveTextContent('at least one cron')
    expect(state().trigger.schedule).toHaveLength(2)
    await userEvent.click(event('schedule'))
    expect(state().trigger.schedule).toBeUndefined()
  })
})

import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '@/App'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { stubLayoutApis } from './env'

stubLayoutApis()

describe('App', () => {
  beforeEach(() => useWorkflowStore.getState().resetToSample())
  afterEach(cleanup)

  it('renders the sample jobs on the canvas with an inspector column', () => {
    const { container } = render(<App />)
    expect(container.querySelectorAll('.react-flow__node')).toHaveLength(4)
    expect(screen.getByRole('complementary', { name: 'Inspector' })).toBeInTheDocument()
  })

  it('adds a job from the toolbar', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Add job' }))
    expect(Object.keys(useWorkflowStore.getState().jobs)).toContain('job_1')
    expect(screen.getByRole('button', { name: 'Fit view' })).toBeInTheDocument()
  })
})

describe('App inspector', () => {
  beforeEach(() => useWorkflowStore.getState().resetToSample())
  afterEach(cleanup)

  it('shows the inspector for the selected job', () => {
    useWorkflowStore.getState().select('lint')
    render(<App />)
    expect(screen.getByRole('textbox', { name: 'Job id' })).toHaveValue('lint')
  })

  it('does not delete the selected job on Backspace from an inspector button', async () => {
    useWorkflowStore.getState().select('lint')
    render(<App />)
    screen.getByRole('button', { name: 'Add run step' }).focus()
    await userEvent.keyboard('{Backspace}')
    expect(useWorkflowStore.getState().jobs.lint).toBeDefined()
  })
})

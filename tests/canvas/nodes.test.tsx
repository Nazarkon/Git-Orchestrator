import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReactFlowProvider, type NodeProps } from '@xyflow/react'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JobNode } from '@/canvas/JobNode'
import { TriggerNode } from '@/canvas/TriggerNode'
import type { Job, TriggerConfig } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { stubLayoutApis } from './env'

stubLayoutApis()

const inFlow = (node: ReactNode) => render(<ReactFlowProvider>{node}</ReactFlowProvider>)
const props = <T,>(data: unknown) => ({ data }) as unknown as T

const trigger = (config: TriggerConfig) =>
  inFlow(<TriggerNode {...props<ComponentProps<typeof TriggerNode>>({ trigger: config })} />)
const job = (value: Job) =>
  inFlow(
    <JobNode {...props<NodeProps & ComponentProps<typeof JobNode>>({ jobId: 'a', job: value })} />,
  )

afterEach(cleanup)

describe('TriggerNode', () => {
  it('lists every enabled event', () => {
    trigger({
      push: { branches: ['main', 'dev'] },
      pullRequest: {},
      workflowDispatch: true,
      schedule: [{ cron: '0 0 * * *' }],
    })
    for (const label of ['push: main, dev', 'pull_request', 'manual', 'cron 0 0 * * *']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('omits disabled events', () => {
    trigger({ workflowDispatch: false, push: {} })
    expect(screen.getByText('push')).toBeInTheDocument()
    expect(screen.queryByText('manual')).not.toBeInTheDocument()
  })
})

describe('JobNode', () => {
  beforeEach(() => useWorkflowStore.getState().resetToSample())

  const value: Job = {
    name: 'Build app',
    runsOn: 'ubuntu-latest',
    needs: [],
    steps: [
      { id: 's1', kind: 'run', name: 'Named', run: 'x' },
      { id: 's2', kind: 'uses', uses: 'actions/checkout@v4' },
      { id: 's3', kind: 'run', run: 'npm ci\nnpm test' },
    ],
  }

  it('shows the name, id, runner and a label per step', () => {
    job(value)
    for (const text of ['Build app', 'a', 'ubuntu-latest', 'Named', 'actions/checkout@v4']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: 'npm ci' })).toBeInTheDocument()
  })

  it('falls back to the id when there is no name', () => {
    job({ ...value, name: undefined })
    expect(screen.getAllByText('a')).toHaveLength(2)
  })

  it('selects the step without bubbling the click to the node', async () => {
    const onNodeClick = vi.fn()
    inFlow(
      <div onClick={onNodeClick}>
        <JobNode {...props<ComponentProps<typeof JobNode>>({ jobId: 'a', job: value })} />
      </div>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Named' }))
    expect(useWorkflowStore.getState()).toMatchObject({
      selectedNodeId: 'a',
      selectedStepId: 's1',
    })
    expect(onNodeClick).not.toHaveBeenCalled()
  })
})

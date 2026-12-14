import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { cn } from 'cn'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { JobNodeData } from '@/workflow/selectors'
import type { Step } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'

function stepLabel(step: Step): string {
  if (step.name) return step.name
  const fallback = step.kind === 'uses' ? step.uses : step.run.split('\n')[0]
  return fallback || 'Empty step'
}

export function JobNode({ data, selected }: NodeProps<Node<JobNodeData, 'job'>>) {
  const { jobId, job } = data
  const selectedStepId = useWorkflowStore((s) => s.selectedStepId)

  return (
    <Card size="sm" className={cn('w-60 overflow-visible', selected && 'ring-2 ring-primary')}>
      <Handle type="target" position={Position.Left} />
      <CardHeader>
        <CardTitle className="truncate">{job.name || jobId}</CardTitle>
        <div className="flex items-center justify-between gap-2">
          <code className="truncate text-xs text-muted-foreground">{jobId}</code>
          <Badge variant="outline">{job.runsOn}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {job.steps.map((step) => (
            <li key={step.id}>
              <button
                type="button"
                className={cn(
                  'nodrag block w-full cursor-pointer truncate rounded-md px-2 py-1 text-left hover:bg-muted',
                  step.id === selectedStepId && 'bg-muted font-medium',
                )}
                onClick={(event) => {
                  event.stopPropagation()
                  useWorkflowStore.getState().select(jobId, step.id)
                }}
              >
                {stepLabel(step)}
              </button>
            </li>
          ))}
        </ul>
      </CardContent>
      <Handle type="source" position={Position.Right} />
    </Card>
  )
}

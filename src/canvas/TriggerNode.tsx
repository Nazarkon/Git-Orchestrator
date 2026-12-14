import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { TriggerNodeData } from '@/workflow/selectors'
import type { TriggerConfig } from '@/workflow/types'
import { cn } from 'cn'

function eventLabels({ push, pullRequest, workflowDispatch, schedule }: TriggerConfig): string[] {
  const withBranches = (event: string, branches?: string[]) =>
    branches?.length ? `${event}: ${branches.join(', ')}` : event
  return [
    ...(push ? [withBranches('push', push.branches)] : []),
    ...(pullRequest ? [withBranches('pull_request', pullRequest.branches)] : []),
    ...(workflowDispatch ? ['manual'] : []),
    ...(schedule ?? []).map(({ cron }) => `cron ${cron}`),
  ]
}

export function TriggerNode({ data, selected }: NodeProps<Node<TriggerNodeData, 'trigger'>>) {
  return (
    <Card size="sm" className={cn('w-56 overflow-visible', selected && 'ring-2 ring-primary')}>
      <CardHeader>
        <CardTitle>Triggers</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-1">
        {eventLabels(data.trigger).map((label, index) => (
          <Badge key={index} variant="secondary" className="max-w-full">
            {label}
          </Badge>
        ))}
      </CardContent>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </Card>
  )
}

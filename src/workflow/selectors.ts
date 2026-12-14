import { useMemo } from 'react'
import type { Edge, Node } from '@xyflow/react'
import {
  TRIGGER_NODE_ID,
  type Job,
  type JobId,
  type NodeId,
  type TriggerConfig,
  type WorkflowDoc,
} from './types'
import { useWorkflowStore } from './useWorkflowStore'

export type TriggerNodeData = { trigger: TriggerConfig }
export type JobNodeData = { jobId: JobId; job: Job }

const ORIGIN = { x: 0, y: 0 }

export function toFlowNodes(doc: WorkflowDoc, selected: NodeId | null): Node[] {
  const trigger: Node<TriggerNodeData> = {
    id: TRIGGER_NODE_ID,
    type: 'trigger',
    position: doc.layout[TRIGGER_NODE_ID] ?? ORIGIN,
    data: { trigger: doc.trigger },
    selected: selected === TRIGGER_NODE_ID,
    deletable: false,
  }
  const jobs = Object.entries(doc.jobs).map(([jobId, job]): Node<JobNodeData> => ({
    id: jobId,
    type: 'job',
    position: doc.layout[jobId] ?? ORIGIN,
    data: { jobId, job },
    selected: selected === jobId,
  }))
  return [trigger, ...jobs]
}

export function toFlowEdges(doc: WorkflowDoc): Edge[] {
  return Object.entries(doc.jobs).flatMap(([jobId, job]): Edge[] => {
    if (job.needs.length === 0) {
      return [
        {
          id: `${TRIGGER_NODE_ID}->${jobId}`,
          source: TRIGGER_NODE_ID,
          target: jobId,
          deletable: false,
          data: { derived: true },
        },
      ]
    }
    return job.needs.map((dep) => ({
      id: `${dep}->${jobId}`,
      source: dep,
      target: jobId,
      deletable: true,
    }))
  })
}

export function useFlowGraph(): { nodes: Node[]; edges: Edge[] } {
  const name = useWorkflowStore((s) => s.name)
  const trigger = useWorkflowStore((s) => s.trigger)
  const jobs = useWorkflowStore((s) => s.jobs)
  const layout = useWorkflowStore((s) => s.layout)
  const selected = useWorkflowStore((s) => s.selectedNodeId)

  const nodes = useMemo(
    () => toFlowNodes({ name, trigger, jobs, layout }, selected),
    [name, trigger, jobs, layout, selected],
  )
  const edges = useMemo(
    () => toFlowEdges({ name, trigger, jobs, layout }),
    [name, trigger, jobs, layout],
  )
  return { nodes, edges }
}

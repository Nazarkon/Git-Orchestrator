import { useEffect, useMemo, useState } from 'react'
import type { Connection, Edge, EdgeChange, Node, NodeChange } from '@xyflow/react'
import { toast } from 'sonner'
import { useFlowGraph } from '@/workflow/selectors'
import { TRIGGER_NODE_ID } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'

type Dimensions = { width: number; height: number }

/**
 * Canvas state and events. The graph is derived from the document; only what
 * React Flow needs and the document must not hold (measured sizes, the selected
 * edge) lives here.
 */
export function useCanvasHandlers() {
  const graph = useFlowGraph()
  const [measured, setMeasured] = useState<Record<string, Dimensions>>({})
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)

  // Selecting a node anywhere drops the edge selection, so Delete never removes both.
  useEffect(
    () =>
      useWorkflowStore.subscribe((state, previous) => {
        if (state.selectedNodeId && state.selectedNodeId !== previous.selectedNodeId) {
          setSelectedEdgeId(null)
        }
      }),
    [],
  )

  const nodes = useMemo(
    (): Node[] =>
      graph.nodes.map((node) =>
        measured[node.id] ? { ...node, measured: measured[node.id] } : node,
      ),
    [graph.nodes, measured],
  )
  const edges = useMemo(
    (): Edge[] => graph.edges.map((edge) => ({ ...edge, selected: edge.id === selectedEdgeId })),
    [graph.edges, selectedEdgeId],
  )

  // React Flow passes a changeset, which is iterable but not an array.
  const onNodesChange = (changes: Iterable<NodeChange>) => {
    const { moveNode, removeJob } = useWorkflowStore.getState()
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        moveNode(change.id, change.position)
      } else if (change.type === 'remove') {
        removeJob(change.id)
        setMeasured((all) =>
          Object.fromEntries(Object.entries(all).filter(([id]) => id !== change.id)),
        )
      } else if (change.type === 'dimensions' && change.dimensions) {
        const { id, dimensions } = change
        setMeasured((all) => ({ ...all, [id]: dimensions }))
      }
    }
  }

  const onEdgesChange = (changes: Iterable<EdgeChange>) => {
    const { removeDependency, select } = useWorkflowStore.getState()
    for (const change of changes) {
      if (change.type === 'remove') {
        // Edge ids are `source->target`; job ids cannot contain `>`.
        const [source, target] = change.id.split('->')
        removeDependency(target, source)
        setSelectedEdgeId(null)
      } else if (change.type === 'select') {
        if (change.selected) {
          select(null)
          setSelectedEdgeId(change.id)
        } else {
          setSelectedEdgeId((id) => (id === change.id ? null : id))
        }
      }
    }
  }

  const onConnect = ({ source, target }: Connection) => {
    const result = useWorkflowStore.getState().addDependency(target, source)
    if (!result.ok) toast.error(result.error)
  }

  const isValidConnection = (connection: Connection | Edge) => connection.source !== TRIGGER_NODE_ID

  const onNodeClick = (_event: unknown, node: { id: string }) =>
    useWorkflowStore.getState().select(node.id)

  const onPaneClick = () => {
    useWorkflowStore.getState().select(null)
    setSelectedEdgeId(null)
  }

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    isValidConnection,
    onNodeClick,
    onPaneClick,
  }
}

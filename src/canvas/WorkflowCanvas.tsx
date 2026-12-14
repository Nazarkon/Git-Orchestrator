import { Background, BackgroundVariant, Controls, MiniMap, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { AddNodeToolbar } from './AddNodeToolbar'
import { JobNode } from './JobNode'
import { TriggerNode } from './TriggerNode'
import { useCanvasHandlers } from './useCanvasHandlers'

const nodeTypes = { trigger: TriggerNode, job: JobNode }
const deleteKeys = ['Backspace', 'Delete']

export function WorkflowCanvas() {
  const canvas = useCanvasHandlers()
  return (
    <ReactFlow {...canvas} nodeTypes={nodeTypes} deleteKeyCode={deleteKeys} fitView>
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap />
      <Controls />
      <AddNodeToolbar />
    </ReactFlow>
  )
}

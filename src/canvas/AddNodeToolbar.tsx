import { Panel, useReactFlow } from '@xyflow/react'
import { Button } from '@/components/ui/button'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'

export function AddNodeToolbar() {
  const { fitView } = useReactFlow()
  return (
    <Panel position="top-left" className="flex gap-2">
      <Button onClick={() => useWorkflowStore.getState().addJob()}>Add job</Button>
      <Button variant="outline" onClick={() => void fitView()}>
        Fit view
      </Button>
    </Panel>
  )
}

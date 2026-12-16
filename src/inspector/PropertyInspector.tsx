import { Input } from '@/components/ui/input'
import { TRIGGER_NODE_ID } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { Field } from './Field'
import { JobForm } from './JobForm'
import { StepForm } from './StepForm'
import { TriggerForm } from './TriggerForm'

function WorkflowForm() {
  const name = useWorkflowStore((s) => s.name)
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-semibold">Workflow</h2>
      <Field label="Workflow name">
        {(id) => (
          <Input
            id={id}
            value={name}
            onChange={(e) => useWorkflowStore.getState().setName(e.target.value)}
          />
        )}
      </Field>
      <p className="text-sm text-muted-foreground">
        Select the trigger, a job or a step on the canvas to edit it.
      </p>
    </div>
  )
}

/** Shows the form for the current selection. Forms are keyed so drafts never leak across it. */
export function PropertyInspector() {
  const nodeId = useWorkflowStore((s) => s.selectedNodeId)
  const stepId = useWorkflowStore((s) => s.selectedStepId)
  const job = useWorkflowStore((s) => (s.selectedNodeId ? s.jobs[s.selectedNodeId] : undefined))

  if (nodeId === TRIGGER_NODE_ID) return <TriggerForm />
  if (!nodeId || !job) return <WorkflowForm />

  const step = job.steps.find((s) => s.id === stepId)
  if (step) return <StepForm key={step.id} jobId={nodeId} step={step} />
  return <JobForm key={nodeId} jobId={nodeId} job={job} />
}

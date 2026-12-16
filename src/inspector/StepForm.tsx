import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { StepPatch } from '@/workflow/graph'
import type { JobId, Step } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { Field } from './Field'
import { KeyValueEditor } from './KeyValueEditor'

const KINDS = ['run', 'uses'] as const

/** A single-line step property; an emptied optional one is removed. */
function TextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string | undefined
  onChange: (value: string) => void
}) {
  return (
    <Field label={label}>
      {(id) => <Input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  )
}

export function StepForm({ jobId, step }: { jobId: JobId; step: Step }) {
  const { select, setStepKind, updateStep } = useWorkflowStore.getState()
  const update = (patch: StepPatch) => updateStep(jobId, step.id, patch)

  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => select(jobId)}>
        Back to job
      </Button>
      <h2 className="font-semibold">Step</h2>
      <div role="group" aria-label="Step kind" className="flex gap-1.5">
        {KINDS.map((kind) => (
          <Button
            key={kind}
            variant={step.kind === kind ? 'default' : 'outline'}
            size="sm"
            aria-pressed={step.kind === kind}
            onClick={() => setStepKind(jobId, step.id, kind)}
          >
            {kind}
          </Button>
        ))}
      </div>
      <TextField
        label="Name"
        value={step.name}
        onChange={(name) => update({ name: name || undefined })}
      />
      {step.kind === 'run' ? (
        <>
          <Field label="run">
            {(id) => (
              <Textarea
                id={id}
                className="font-mono"
                value={step.run}
                onChange={(e) => update({ run: e.target.value })}
              />
            )}
          </Field>
          <TextField
            label="shell"
            value={step.shell}
            onChange={(shell) => update({ shell: shell || undefined })}
          />
          <TextField
            label="working-directory"
            value={step.workingDirectory}
            onChange={(dir) => update({ workingDirectory: dir || undefined })}
          />
        </>
      ) : (
        <>
          <TextField label="uses" value={step.uses} onChange={(uses) => update({ uses })} />
          <KeyValueEditor
            label="with"
            value={step.with}
            onChange={(withArgs) => update({ with: withArgs })}
          />
        </>
      )}
      <KeyValueEditor label="env" value={step.env} onChange={(env) => update({ env })} />
    </div>
  )
}

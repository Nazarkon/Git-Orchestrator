import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { stepLabel } from '@/workflow/stepLabel'
import type { Job, JobId, Step } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { validateJobId } from '@/workflow/validation'
import { ErrorText, Field } from './Field'
import { KeyValueEditor } from './KeyValueEditor'

const RUNNERS = ['ubuntu-latest', 'windows-latest', 'macos-latest']

/** Renames on blur or Enter only, so `needs` never follow a half-typed id. */
function JobIdInput({ jobId }: { jobId: JobId }) {
  const jobs = useWorkflowStore((s) => s.jobs)
  const [draft, setDraft] = useState(jobId)
  const otherIds = Object.keys(jobs).filter((id) => id !== jobId)
  const error = draft === jobId ? null : validateJobId(draft, otherIds)

  const commit = () => {
    if (draft !== jobId && !error) useWorkflowStore.getState().renameJob(jobId, draft)
  }

  return (
    <>
      <Field label="Job id">
        {(id) => (
          <Input
            id={id}
            className="font-mono"
            aria-invalid={error !== null}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit()
              else if (e.key === 'Escape') setDraft(jobId)
            }}
          />
        )}
      </Field>
      {error && <ErrorText>{error}</ErrorText>}
    </>
  )
}

function StepList({ jobId, steps }: { jobId: JobId; steps: Step[] }) {
  const store = useWorkflowStore.getState

  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">Steps</h3>
      <ol className="flex flex-col gap-1">
        {steps.map((step, index) => (
          <li key={step.id} className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="min-w-0 flex-1 justify-start"
              onClick={() => store().select(jobId, step.id)}
            >
              <span className="truncate">{stepLabel(step)}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move step ${index + 1} up`}
              disabled={index === 0}
              onClick={() => store().moveStep(jobId, index, index - 1)}
            >
              ↑
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move step ${index + 1} down`}
              disabled={index === steps.length - 1}
              onClick={() => store().moveStep(jobId, index, index + 1)}
            >
              ↓
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete step ${index + 1}`}
              disabled={steps.length === 1}
              onClick={() => store().removeStep(jobId, step.id)}
            >
              ×
            </Button>
          </li>
        ))}
      </ol>
      <div className="flex gap-1.5">
        <Button variant="outline" size="sm" onClick={() => store().addStep(jobId, 'run')}>
          Add run step
        </Button>
        <Button variant="outline" size="sm" onClick={() => store().addStep(jobId, 'uses')}>
          Add uses step
        </Button>
      </div>
    </section>
  )
}

export function JobForm({ jobId, job }: { jobId: JobId; job: Job }) {
  const { updateJob, removeDependency } = useWorkflowStore.getState()

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-semibold">Job</h2>
      <JobIdInput jobId={jobId} />
      <Field label="Name">
        {(id) => (
          <Input
            id={id}
            value={job.name ?? ''}
            onChange={(e) => updateJob(jobId, { name: e.target.value || undefined })}
          />
        )}
      </Field>
      <Field label="runs-on">
        {(id) => (
          <>
            <Input
              id={id}
              list={`${id}-runners`}
              value={job.runsOn}
              onChange={(e) => updateJob(jobId, { runsOn: e.target.value })}
            />
            <datalist id={`${id}-runners`}>
              {RUNNERS.map((runner) => (
                <option key={runner} value={runner} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <KeyValueEditor label="env" value={job.env} onChange={(env) => updateJob(jobId, { env })} />
      <StepList jobId={jobId} steps={job.steps} />
      {job.needs.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h3 className="text-sm font-medium">Depends on</h3>
          <div className="flex flex-wrap gap-1.5">
            {job.needs.map((need) => (
              <Badge key={need} variant="secondary">
                {need}
                <button
                  type="button"
                  className="cursor-pointer"
                  aria-label={`Remove dependency ${need}`}
                  onClick={() => removeDependency(jobId, need)}
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

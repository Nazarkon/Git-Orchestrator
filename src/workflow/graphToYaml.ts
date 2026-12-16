import { stringify } from 'yaml'
import type { Job, KV, Step, TriggerConfig, WorkflowDoc } from './types'

/** `undefined` for a missing or empty value, so `compact` drops it. */
const filled = <T extends string | KV | unknown[]>(value: T | undefined) =>
  value === undefined || Object.keys(value).length === 0 ? undefined : value

const compact = (object: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined))

/** An event without a branch filter is written as an empty key. */
const branchEvent = (event: { branches?: string[] } | undefined) =>
  event && (filled(event.branches) ? { branches: event.branches } : null)

function toTriggerObject({ push, pullRequest, workflowDispatch, schedule }: TriggerConfig) {
  return compact({
    push: branchEvent(push),
    pull_request: branchEvent(pullRequest),
    workflow_dispatch: workflowDispatch ? null : undefined,
    schedule: filled(schedule),
  })
}

// `run` and `uses` are kept even when empty: a step without either is invalid.
function toStepObject(step: Step) {
  const command =
    step.kind === 'uses'
      ? { uses: step.uses, with: filled(step.with) }
      : {
          run: step.run,
          shell: filled(step.shell),
          'working-directory': filled(step.workingDirectory),
        }
  return compact({ name: filled(step.name), ...command, env: filled(step.env) })
}

function toJobObject(job: Job) {
  return compact({
    name: filled(job.name),
    'runs-on': job.runsOn,
    needs: filled(job.needs),
    env: filled(job.env),
    steps: job.steps.map(toStepObject),
  })
}

/** The document as a plain GitHub-shaped object; canvas-only data is left out. */
export function toWorkflowObject(doc: WorkflowDoc): Record<string, unknown> {
  return compact({
    name: filled(doc.name),
    on: toTriggerObject(doc.trigger),
    jobs: Object.fromEntries(Object.entries(doc.jobs).map(([id, job]) => [id, toJobObject(job)])),
  })
}

export function graphToYaml(doc: WorkflowDoc): string {
  return stringify(toWorkflowObject(doc), { nullStr: '', lineWidth: 0 })
}

import { hasAnyEvent, validateJobId, wouldCreateCycle } from './validation'
import type {
  Job,
  JobId,
  NodeId,
  OpResult,
  RunStep,
  Step,
  TriggerConfig,
  UsesStep,
  WorkflowDoc,
  XY,
} from './types'

export type StepPatch = Partial<Omit<RunStep, 'id' | 'kind'>> &
  Partial<Omit<UsesStep, 'id' | 'kind'>>

const RUN_KEYS = ['name', 'run', 'shell', 'workingDirectory', 'env'] as const
const USES_KEYS = ['name', 'uses', 'with', 'env'] as const

const fail = (error: string): OpResult => ({ ok: false, error })

function newStep(kind: Step['kind']): Step {
  const id = crypto.randomUUID()
  return kind === 'run' ? { id, kind, run: '' } : { id, kind, uses: '' }
}

/** Applies `fn` to one job; returns the doc untouched when the job is unknown. */
function mapJob(doc: WorkflowDoc, id: JobId, fn: (job: Job) => Job): WorkflowDoc {
  const job = doc.jobs[id]
  if (!job) return doc
  return { ...doc, jobs: { ...doc.jobs, [id]: fn(job) } }
}

export function addJob(doc: WorkflowDoc, position?: XY): { doc: WorkflowDoc; id: JobId } {
  let n = 1
  while (`job_${n}` in doc.jobs) n++
  const id = `job_${n}`
  const maxX = Math.max(0, ...Object.values(doc.layout).map((p) => p.x))
  const job: Job = {
    runsOn: 'ubuntu-latest',
    needs: [],
    steps: [{ id: crypto.randomUUID(), kind: 'run', run: 'echo "Hello"' }],
  }
  return {
    id,
    doc: {
      ...doc,
      jobs: { ...doc.jobs, [id]: job },
      layout: { ...doc.layout, [id]: position ?? { x: maxX + 300, y: 150 } },
    },
  }
}

export function removeJob(doc: WorkflowDoc, id: JobId): WorkflowDoc {
  if (!(id in doc.jobs)) return doc
  const jobs: Record<JobId, Job> = {}
  for (const [key, job] of Object.entries(doc.jobs)) {
    if (key === id) continue
    jobs[key] = { ...job, needs: job.needs.filter((n) => n !== id) }
  }
  const layout = { ...doc.layout }
  delete layout[id]
  return { ...doc, jobs, layout }
}

export function renameJob(doc: WorkflowDoc, oldId: JobId, newId: JobId): OpResult {
  if (!(oldId in doc.jobs)) return fail('Unknown job')
  if (oldId === newId) return { ok: true, doc }
  const error = validateJobId(newId, Object.keys(doc.jobs))
  if (error) return fail(error)

  // Rebuild the objects so the renamed job keeps its position in key order.
  const jobs: Record<JobId, Job> = {}
  for (const [key, job] of Object.entries(doc.jobs)) {
    const needs = job.needs.map((n) => (n === oldId ? newId : n))
    jobs[key === oldId ? newId : key] = { ...job, needs }
  }
  const layout: Record<NodeId, XY> = {}
  for (const [key, pos] of Object.entries(doc.layout)) {
    layout[key === oldId ? newId : key] = pos
  }
  return { ok: true, doc: { ...doc, jobs, layout } }
}

export function updateJob(
  doc: WorkflowDoc,
  id: JobId,
  patch: Partial<Pick<Job, 'name' | 'runsOn' | 'env'>>,
): WorkflowDoc {
  return mapJob(doc, id, (job) => ({ ...job, ...patch }))
}

export function addStep(
  doc: WorkflowDoc,
  jobId: JobId,
  kind: Step['kind'],
): { doc: WorkflowDoc; stepId: string } {
  const step = newStep(kind)
  return {
    stepId: step.id,
    doc: mapJob(doc, jobId, (job) => ({ ...job, steps: [...job.steps, step] })),
  }
}

export function updateStep(
  doc: WorkflowDoc,
  jobId: JobId,
  stepId: string,
  patch: StepPatch,
): WorkflowDoc {
  return mapJob(doc, jobId, (job) => ({
    ...job,
    steps: job.steps.map((step): Step => {
      if (step.id !== stepId) return step
      const allowed: readonly string[] = step.kind === 'run' ? RUN_KEYS : USES_KEYS
      const filtered = Object.fromEntries(
        Object.entries(patch).filter(([key]) => allowed.includes(key)),
      )
      return { ...step, ...filtered } as Step
    }),
  }))
}

export function setStepKind(
  doc: WorkflowDoc,
  jobId: JobId,
  stepId: string,
  kind: Step['kind'],
): WorkflowDoc {
  return mapJob(doc, jobId, (job) => ({
    ...job,
    steps: job.steps.map((step): Step => {
      if (step.id !== stepId || step.kind === kind) return step
      const shared = {
        id: step.id,
        ...(step.name !== undefined ? { name: step.name } : {}),
        ...(step.env !== undefined ? { env: step.env } : {}),
      }
      return kind === 'run' ? { ...shared, kind, run: '' } : { ...shared, kind, uses: '' }
    }),
  }))
}

export function removeStep(doc: WorkflowDoc, jobId: JobId, stepId: string): OpResult {
  const job = doc.jobs[jobId]
  if (!job) return fail('Unknown job')
  if (!job.steps.some((s) => s.id === stepId)) return { ok: true, doc }
  if (job.steps.length <= 1) return fail('A job needs at least one step')
  return {
    ok: true,
    doc: mapJob(doc, jobId, (j) => ({ ...j, steps: j.steps.filter((s) => s.id !== stepId) })),
  }
}

export function moveStep(doc: WorkflowDoc, jobId: JobId, from: number, to: number): WorkflowDoc {
  return mapJob(doc, jobId, (job) => {
    const last = job.steps.length - 1
    if (from < 0 || from > last || to < 0 || to > last || from === to) return job
    const steps = [...job.steps]
    const [moved] = steps.splice(from, 1)
    steps.splice(to, 0, moved)
    return { ...job, steps }
  })
}

export function addDependency(doc: WorkflowDoc, jobId: JobId, dependsOn: JobId): OpResult {
  if (!(jobId in doc.jobs) || !(dependsOn in doc.jobs)) return fail('Unknown job')
  if (jobId === dependsOn) return fail('A job cannot depend on itself')
  if (doc.jobs[jobId].needs.includes(dependsOn)) return { ok: true, doc }
  if (wouldCreateCycle(doc.jobs, jobId, dependsOn)) return fail('This would create a cycle')
  return {
    ok: true,
    doc: mapJob(doc, jobId, (job) => ({ ...job, needs: [...job.needs, dependsOn] })),
  }
}

export function removeDependency(doc: WorkflowDoc, jobId: JobId, dependsOn: JobId): WorkflowDoc {
  return mapJob(doc, jobId, (job) => ({ ...job, needs: job.needs.filter((n) => n !== dependsOn) }))
}

export function setTrigger(doc: WorkflowDoc, trigger: TriggerConfig): OpResult {
  const next: TriggerConfig = { ...trigger }
  if (next.schedule) next.schedule = next.schedule.filter((s) => s.cron.trim() !== '')
  if (!hasAnyEvent(next)) return fail('Select at least one trigger event')
  return { ok: true, doc: { ...doc, trigger: next } }
}

export function moveNode(doc: WorkflowDoc, id: NodeId, position: XY): WorkflowDoc {
  return { ...doc, layout: { ...doc.layout, [id]: position } }
}

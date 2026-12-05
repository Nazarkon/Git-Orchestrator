import type { Job, JobId, TriggerConfig } from './types'

export const JOB_ID_PATTERN = /^[A-Za-z_][A-Za-z0-9_-]*$/

/** Returns an error message, or null when `id` is a valid, unused job id. */
export function validateJobId(id: string, existing: JobId[]): string | null {
  if (id === '') return 'Job id is required.'
  if (!JOB_ID_PATTERN.test(id)) {
    return 'Job id must start with a letter or _ and contain only letters, digits, - or _.'
  }
  if (existing.includes(id)) return `Job id "${id}" already exists.`
  return null
}

/**
 * Would adding "`jobId` needs `dependsOn`" create a cycle? True when the ids
 * are equal, or `jobId` is reachable from `dependsOn` by following `needs`.
 */
export function wouldCreateCycle(
  jobs: Record<JobId, Job>,
  jobId: JobId,
  dependsOn: JobId,
): boolean {
  if (jobId === dependsOn) return true
  const visited = new Set<JobId>()
  const stack: JobId[] = [dependsOn]
  while (stack.length > 0) {
    const current = stack.pop() as JobId
    if (current === jobId) return true
    if (visited.has(current)) continue
    visited.add(current)
    stack.push(...(jobs[current]?.needs ?? []))
  }
  return false
}

export function hasAnyEvent(t: TriggerConfig): boolean {
  return (
    t.push !== undefined ||
    t.pullRequest !== undefined ||
    t.workflowDispatch === true ||
    (t.schedule?.length ?? 0) > 0
  )
}

import type { Step } from '@/workflow/types'

export function stepLabel(step: Step): string {
  if (step.name) return step.name
  const fallback = step.kind === 'uses' ? step.uses : step.run.split('\n')[0]
  return fallback || 'Empty step'
}

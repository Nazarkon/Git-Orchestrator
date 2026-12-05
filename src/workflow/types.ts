export type JobId = string
export const TRIGGER_NODE_ID = '$trigger'
export type NodeId = JobId | typeof TRIGGER_NODE_ID
export type XY = { x: number; y: number }
export type KV = Record<string, string>

// `kind` is an internal discriminant; it is never serialized to YAML.
export interface RunStep {
  id: string
  kind: 'run'
  name?: string
  run: string
  shell?: string
  workingDirectory?: string
  env?: KV
}

export interface UsesStep {
  id: string
  kind: 'uses'
  name?: string
  uses: string
  with?: KV
  env?: KV
}

export type Step = RunStep | UsesStep

export interface Job {
  name?: string
  runsOn: string
  needs: JobId[]
  env?: KV
  steps: Step[]
}

export interface TriggerConfig {
  push?: { branches?: string[] }
  pullRequest?: { branches?: string[] }
  workflowDispatch?: boolean
  schedule?: { cron: string }[]
}

export interface WorkflowDoc {
  name: string
  trigger: TriggerConfig
  jobs: Record<JobId, Job>
  layout: Record<NodeId, XY>
}

export type OpResult = { ok: true; doc: WorkflowDoc } | { ok: false; error: string }

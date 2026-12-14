import { create } from 'zustand'
import * as graph from './graph'
import { sampleWorkflow } from './sample'
import type { Job, JobId, NodeId, OpResult, Step, TriggerConfig, WorkflowDoc, XY } from './types'

export type ActionResult = { ok: true } | { ok: false; error: string }

export interface WorkflowState extends WorkflowDoc {
  selectedNodeId: NodeId | null
  selectedStepId: string | null
  setName(name: string): void
  addJob(position?: XY): JobId
  removeJob(id: JobId): void
  renameJob(oldId: JobId, newId: JobId): ActionResult
  updateJob(id: JobId, patch: Partial<Pick<Job, 'name' | 'runsOn' | 'env'>>): void
  addStep(jobId: JobId, kind: Step['kind']): string
  updateStep(jobId: JobId, stepId: string, patch: graph.StepPatch): void
  setStepKind(jobId: JobId, stepId: string, kind: Step['kind']): void
  removeStep(jobId: JobId, stepId: string): ActionResult
  moveStep(jobId: JobId, from: number, to: number): void
  addDependency(jobId: JobId, dependsOn: JobId): ActionResult
  removeDependency(jobId: JobId, dependsOn: JobId): void
  setTrigger(trigger: TriggerConfig): ActionResult
  moveNode(id: NodeId, position: XY): void
  select(nodeId: NodeId | null, stepId?: string | null): void
  resetToSample(): void
}

export function getDoc({ name, trigger, jobs, layout }: WorkflowState): WorkflowDoc {
  return { name, trigger, jobs, layout }
}

const noSelection = { selectedNodeId: null, selectedStepId: null }

export const useWorkflowStore = create<WorkflowState>()((set, get) => {
  const apply = (fn: (doc: WorkflowDoc) => WorkflowDoc) => set(fn(getDoc(get())))

  /** Stores the doc of a successful op and hides it from the caller. */
  const commit = (result: OpResult): ActionResult => {
    if (!result.ok) return result
    set(result.doc)
    return { ok: true }
  }

  return {
    ...sampleWorkflow(),
    ...noSelection,

    setName: (name) => set({ name }),

    addJob: (position) => {
      const { doc, id } = graph.addJob(getDoc(get()), position)
      set({ ...doc, selectedNodeId: id, selectedStepId: null })
      return id
    },

    removeJob: (id) => {
      apply((doc) => graph.removeJob(doc, id))
      if (get().selectedNodeId === id) set(noSelection)
    },

    renameJob: (oldId, newId) => {
      const result = commit(graph.renameJob(getDoc(get()), oldId, newId))
      if (result.ok && get().selectedNodeId === oldId) set({ selectedNodeId: newId })
      return result
    },

    updateJob: (id, patch) => apply((doc) => graph.updateJob(doc, id, patch)),

    addStep: (jobId, kind) => {
      const { doc, stepId } = graph.addStep(getDoc(get()), jobId, kind)
      set(doc)
      return stepId
    },

    updateStep: (jobId, stepId, patch) =>
      apply((doc) => graph.updateStep(doc, jobId, stepId, patch)),

    setStepKind: (jobId, stepId, kind) =>
      apply((doc) => graph.setStepKind(doc, jobId, stepId, kind)),

    removeStep: (jobId, stepId) => {
      const result = commit(graph.removeStep(getDoc(get()), jobId, stepId))
      if (result.ok && get().selectedStepId === stepId) set({ selectedStepId: null })
      return result
    },

    moveStep: (jobId, from, to) => apply((doc) => graph.moveStep(doc, jobId, from, to)),

    addDependency: (jobId, dependsOn) =>
      commit(graph.addDependency(getDoc(get()), jobId, dependsOn)),

    removeDependency: (jobId, dependsOn) =>
      apply((doc) => graph.removeDependency(doc, jobId, dependsOn)),

    setTrigger: (trigger) => commit(graph.setTrigger(getDoc(get()), trigger)),

    moveNode: (id, position) => apply((doc) => graph.moveNode(doc, id, position)),

    select: (nodeId, stepId = null) => set({ selectedNodeId: nodeId, selectedStepId: stepId }),

    resetToSample: () => set({ ...sampleWorkflow(), ...noSelection }),
  }
})

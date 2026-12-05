import { TRIGGER_NODE_ID, type Job, type RunStep, type UsesStep, type WorkflowDoc } from './types'

const run = (cmd: string): RunStep => ({
  id: crypto.randomUUID(),
  kind: 'run',
  run: cmd,
})

const uses = (action: string, withArgs?: Record<string, string>): UsesStep => ({
  id: crypto.randomUUID(),
  kind: 'uses',
  uses: action,
  ...(withArgs ? { with: withArgs } : {}),
})

export function emptyWorkflow(): WorkflowDoc {
  return {
    name: 'Workflow',
    trigger: { workflowDispatch: true },
    jobs: {},
    layout: { [TRIGGER_NODE_ID]: { x: 0, y: 0 } },
  }
}

export function sampleWorkflow(): WorkflowDoc {
  const setupNode = () => uses('actions/setup-node@v4', { 'node-version': '20' })

  const lint: Job = {
    runsOn: 'ubuntu-latest',
    needs: [],
    steps: [uses('actions/checkout@v4'), setupNode(), run('npm ci'), run('npm run lint')],
  }
  const test: Job = {
    runsOn: 'ubuntu-latest',
    needs: [],
    steps: [uses('actions/checkout@v4'), setupNode(), run('npm ci'), run('npm test')],
  }
  const build: Job = {
    runsOn: 'ubuntu-latest',
    needs: ['lint', 'test'],
    steps: [uses('actions/checkout@v4'), run('npm ci'), run('npm run build')],
  }

  return {
    name: 'CI',
    trigger: {
      push: { branches: ['main'] },
      pullRequest: { branches: ['main'] },
      workflowDispatch: true,
    },
    jobs: { lint, test, build },
    layout: {
      [TRIGGER_NODE_ID]: { x: 0, y: 150 },
      lint: { x: 300, y: 50 },
      test: { x: 300, y: 250 },
      build: { x: 600, y: 150 },
    },
  }
}

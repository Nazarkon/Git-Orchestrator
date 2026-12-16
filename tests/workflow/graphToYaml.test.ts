import Ajv from 'ajv'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { addJob, addStep } from '@/workflow/graph'
import { graphToYaml, toWorkflowObject } from '@/workflow/graphToYaml'
import { emptyWorkflow, sampleWorkflow } from '@/workflow/sample'
import type { Job, WorkflowDoc } from '@/workflow/types'
import schema from '../schema/github-workflow.json'

const validate = new Ajv({ strict: false, allErrors: true }).compile(schema)

function expectValid(doc: WorkflowDoc) {
  const ok = validate(parse(graphToYaml(doc)))
  expect(ok, JSON.stringify(validate.errors)).toBe(true)
}

const job = (patch: Partial<Job> = {}): Job => ({
  runsOn: 'ubuntu-latest',
  needs: [],
  steps: [{ id: 's1', kind: 'run', run: 'npm test' }],
  ...patch,
})

const docWith = (patch: Partial<WorkflowDoc> = {}): WorkflowDoc => ({
  ...emptyWorkflow(),
  jobs: { only: job() },
  ...patch,
})

const fixtures: [string, WorkflowDoc][] = [
  ['single job', docWith()],
  [
    'all four triggers',
    docWith({
      trigger: {
        push: { branches: ['main', 'release/*'] },
        pullRequest: { branches: ['main'] },
        workflowDispatch: true,
        schedule: [{ cron: '0 0 * * *' }, { cron: '*/5 * * * *' }],
      },
    }),
  ],
  [
    'uses step with inputs',
    docWith({
      jobs: {
        only: job({
          steps: [{ id: 's1', kind: 'uses', uses: 'actions/setup-node@v4', with: { a: '1' } }],
        }),
      },
    }),
  ],
  [
    'run step with shell and working directory',
    docWith({
      jobs: {
        only: job({
          steps: [{ id: 's1', kind: 'run', run: 'ls', shell: 'bash', workingDirectory: 'app' }],
        }),
      },
    }),
  ],
  [
    'job with env and display name',
    docWith({ jobs: { only: job({ name: 'Only job', env: { CI: 'true' } }) } }),
  ],
  [
    'newly added, still empty steps',
    addStep(addStep(docWith(), 'only', 'run').doc, 'only', 'uses').doc,
  ],
  ['job added from the toolbar', addJob(emptyWorkflow()).doc],
]

describe('schema', () => {
  it('rejects a workflow without runs-on, so the checks below can fail', () => {
    expect(validate({ on: { push: null }, jobs: { a: { steps: [{ run: 'x' }] } } })).toBe(false)
  })

  it('accepts the sample', () => expectValid(sampleWorkflow()))

  it.each(fixtures)('accepts: %s', (_name, doc) => expectValid(doc))
})

describe('toWorkflowObject', () => {
  it('maps needs and omits empty needs', () => {
    const { jobs } = toWorkflowObject(sampleWorkflow()) as {
      jobs: Record<string, { needs?: string[] }>
    }
    expect(jobs.build.needs).toEqual(['lint', 'test'])
    expect(jobs.lint).not.toHaveProperty('needs')
  })

  it('writes events without filters as null', () => {
    const trigger = { push: {}, pullRequest: { branches: [] }, workflowDispatch: false }
    expect(toWorkflowObject(docWith({ trigger })).on).toEqual({ push: null, pull_request: null })
  })

  it('omits an empty schedule, env and with', () => {
    const doc = docWith({
      trigger: { push: {}, schedule: [] },
      jobs: {
        only: job({
          env: {},
          steps: [{ id: 's1', kind: 'uses', uses: 'a/b@v1', with: {}, env: {} }],
        }),
      },
    })
    expect(toWorkflowObject(doc)).toEqual({
      name: 'Workflow',
      on: { push: null },
      jobs: { only: { 'runs-on': 'ubuntu-latest', steps: [{ uses: 'a/b@v1' }] } },
    })
  })

  it('keeps the documented key order', () => {
    const doc = docWith({
      jobs: {
        first: job(),
        only: job({
          env: { A: '1' },
          name: 'N',
          needs: ['first'],
          steps: [
            {
              env: { B: '2' },
              workingDirectory: 'app',
              shell: 'sh',
              run: 'ls',
              name: 'List',
              kind: 'run',
              id: 's1',
            },
          ],
        }),
      },
    })
    const only = (toWorkflowObject(doc).jobs as Record<string, { steps: object[] }>).only
    expect(Object.keys(only)).toEqual(['name', 'runs-on', 'needs', 'env', 'steps'])
    expect(Object.keys(only.steps[0])).toEqual(['name', 'run', 'shell', 'working-directory', 'env'])
  })
})

describe('graphToYaml', () => {
  it('never emits canvas-only data', () => {
    const yaml = graphToYaml(sampleWorkflow())
    for (const text of ['layout', 'kind', '$trigger', 'id:']) expect(yaml).not.toContain(text)
  })

  it('emits workflow_dispatch as an empty key', () => {
    expect(graphToYaml(sampleWorkflow())).toMatch(/^\s+workflow_dispatch:\s*$/m)
  })

  it('round-trips tricky strings exactly', () => {
    const doc = docWith({
      name: 'on',
      trigger: { schedule: [{ cron: '*/5 * * * *' }] },
      jobs: {
        only: job({
          name: 'yes',
          env: { FLAG: 'true', MODE: 'on', N: '01', EMPTY: '', NIL: 'null', C: 'a: b # c' },
          steps: [
            { id: 's1', kind: 'run', run: 'echo "a: b" # not a comment\nnpm test' },
            { id: 's2', kind: 'run', run: '  indented\n\ntrailing newline\n' },
            { id: 's3', kind: 'uses', uses: 'actions/checkout@v4', with: { ref: '*main' } },
          ],
        }),
      },
    })
    const yaml = graphToYaml(doc)
    expect(parse(yaml)).toEqual(toWorkflowObject(doc))
    expect(yaml).toContain('run: |')
  })

  it('does not fold long commands', () => {
    const run = `echo ${'word '.repeat(40)}end`
    const yaml = graphToYaml(
      docWith({ jobs: { only: job({ steps: [{ id: 's1', kind: 'run', run }] }) } }),
    )
    expect(yaml).toContain(`run: ${run}`)
  })

  it('matches snapshot for the sample', () => {
    expect(graphToYaml(sampleWorkflow())).toMatchSnapshot()
  })
})

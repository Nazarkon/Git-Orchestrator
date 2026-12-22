import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint()

async function isBlocked(filePath: string, specifier: string) {
  const [result] = await eslint.lintText(`import * as dep from '${specifier}'\nexport { dep }\n`, {
    filePath,
  })
  return result.messages.some((m) => m.ruleId === 'no-restricted-imports')
}

describe('import boundaries between bounded contexts', () => {
  it.each([
    ['src/workflow/graph.ts', '@/canvas/JobNode'],
    ['src/workflow/graph.ts', '../canvas/JobNode'],
    ['src/workflow/graph.ts', '@/inspector/Field'],
    ['src/workflow/graph.ts', '@/components/ui/button'],
    ['src/workflow/graph.ts', '@xyflow/react'],
    ['src/workflow/selectors.ts', '@/canvas/JobNode'],
    ['src/inspector/JobForm.tsx', '@/canvas/JobNode'],
    ['src/inspector/JobForm.tsx', '@xyflow/react'],
    ['src/canvas/JobNode.tsx', '@/inspector/Field'],
    ['src/canvas/JobNode.tsx', '../inspector/Field'],
  ])('%s must not import %s', async (filePath, specifier) => {
    expect(await isBlocked(filePath, specifier)).toBe(true)
  })

  it.each([
    ['src/canvas/JobNode.tsx', '@/workflow/types'],
    ['src/canvas/JobNode.tsx', '@xyflow/react'],
    ['src/inspector/JobForm.tsx', '@/workflow/graph'],
    ['src/workflow/graph.ts', './validation'],
    // known leak, see docs/bc-map.md section 6
    ['src/workflow/selectors.ts', '@xyflow/react'],
    ['src/App.tsx', '@/canvas/WorkflowCanvas'],
  ])('%s may import %s', async (filePath, specifier) => {
    expect(await isBlocked(filePath, specifier)).toBe(false)
  })
})

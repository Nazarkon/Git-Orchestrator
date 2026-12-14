import { act, cleanup, renderHook } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCanvasHandlers } from '@/canvas/useCanvasHandlers'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'

const store = () => useWorkflowStore.getState()
const setup = () => renderHook(() => useCanvasHandlers()).result
const connect = (source: string, target: string) => ({
  source,
  target,
  sourceHandle: null,
  targetHandle: null,
})

describe('useCanvasHandlers', () => {
  beforeEach(() => store().resetToSample())
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('moves a node on a position change', () => {
    const canvas = setup()
    act(() =>
      canvas.current.onNodesChange([{ id: 'lint', type: 'position', position: { x: 5, y: 7 } }]),
    )
    expect(store().layout.lint).toEqual({ x: 5, y: 7 })
  })

  it('keeps the position when a change carries none', () => {
    const canvas = setup()
    act(() => canvas.current.onNodesChange([{ id: 'lint', type: 'position', dragging: false }]))
    expect(store().layout.lint).toEqual({ x: 300, y: 50 })
  })

  it('accepts any iterable of changes', () => {
    const canvas = setup()
    act(() => canvas.current.onNodesChange(new Set([{ id: 'lint', type: 'remove' as const }])))
    expect(store().jobs.lint).toBeUndefined()
  })

  it('keeps measured dimensions on the derived node', () => {
    const canvas = setup()
    const dimensions = { width: 200, height: 100 }
    act(() => canvas.current.onNodesChange([{ id: 'lint', type: 'dimensions', dimensions }]))
    expect(canvas.current.nodes.find((n) => n.id === 'lint')?.measured).toEqual(dimensions)
  })

  it('removes a dependency when a needs edge is removed', () => {
    const canvas = setup()
    act(() => canvas.current.onEdgesChange([{ id: 'lint->build', type: 'remove' }]))
    expect(store().jobs.build.needs).toEqual(['test'])
  })

  it('adds a dependency on connect', () => {
    const canvas = setup()
    act(() => canvas.current.onConnect(connect('lint', 'test')))
    expect(store().jobs.test.needs).toEqual(['lint'])
  })

  it('shows a toast and changes nothing when the connection makes a cycle', () => {
    const error = vi.spyOn(toast, 'error')
    const canvas = setup()
    act(() => canvas.current.onConnect(connect('build', 'lint')))
    expect(error).toHaveBeenCalledWith('This would create a cycle')
    expect(store().jobs.lint.needs).toEqual([])
  })

  it('rejects only connections that start at the trigger', () => {
    const canvas = setup()
    expect(canvas.current.isValidConnection(connect('$trigger', 'build'))).toBe(false)
    expect(canvas.current.isValidConnection(connect('build', 'lint'))).toBe(true)
  })

  it('selects a node on click and clears on pane click', () => {
    const canvas = setup()
    act(() => canvas.current.onNodeClick(null, { id: 'lint' }))
    expect(store().selectedNodeId).toBe('lint')
    act(() => canvas.current.onPaneClick())
    expect(store().selectedNodeId).toBeNull()
  })

  it('never keeps a node and an edge selected together', () => {
    const canvas = setup()
    const selectedEdges = () => canvas.current.edges.filter((e) => e.selected).map((e) => e.id)
    act(() => store().select('lint'))
    act(() => canvas.current.onEdgesChange([{ id: 'lint->build', type: 'select', selected: true }]))
    expect(store().selectedNodeId).toBeNull()
    expect(selectedEdges()).toEqual(['lint->build'])

    act(() => store().select('test'))
    expect(selectedEdges()).toEqual([])
    // The edge selection must not come back once the node is deselected.
    act(() => canvas.current.onPaneClick())
    expect(selectedEdges()).toEqual([])
  })

  it('deselects an edge on its deselect change', () => {
    const canvas = setup()
    act(() => canvas.current.onEdgesChange([{ id: 'lint->build', type: 'select', selected: true }]))
    act(() =>
      canvas.current.onEdgesChange([{ id: 'lint->build', type: 'select', selected: false }]),
    )
    expect(canvas.current.edges.some((e) => e.selected)).toBe(false)
  })
})

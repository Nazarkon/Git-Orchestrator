import { describe, expect, it } from 'vitest'
import { parseList } from '@/inspector/parseList'

describe('parseList', () => {
  it('splits, trims, drops empties', () => {
    expect(parseList(' main, ,dev ,')).toEqual(['main', 'dev'])
  })

  it('returns an empty list for blank input', () => {
    expect(parseList('  ')).toEqual([])
  })
})

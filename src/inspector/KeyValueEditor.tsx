import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { KV } from '@/workflow/types'
import { ErrorText } from './Field'

type Row = [key: string, value: string]

interface Props {
  /** Names the entries in control labels, e.g. `env`. */
  label: string
  value: KV | undefined
  onChange: (kv: KV | undefined) => void
}

const toRows = (kv: KV | undefined): Row[] => Object.entries(kv ?? {})

const hasDuplicateKeys = (rows: Row[]) => {
  const keys = rows.map(([key]) => key).filter(Boolean)
  return new Set(keys).size !== keys.length
}

/**
 * Edits a string map as rows. Rows are local state, so a half-typed entry can
 * exist before it is valid: rows without a key are not emitted, and nothing is
 * emitted while two rows share a key.
 */
export function KeyValueEditor({ label, value, onChange }: Props) {
  const [state, setState] = useState(() => ({ source: value, rows: toRows(value) }))
  if (state.source !== value) setState({ source: value, rows: toRows(value) })
  const { rows } = state

  const update = (next: Row[]) => {
    if (hasDuplicateKeys(next)) {
      setState({ source: value, rows: next })
      return
    }
    const entries = next.filter(([key]) => key !== '')
    const kv = entries.length ? Object.fromEntries(entries) : undefined
    setState({ source: kv, rows: next })
    onChange(kv)
  }

  const edit = (index: number, row: Row) => update(rows.map((r, i) => (i === index ? row : r)))

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      {rows.map(([key, val], index) => (
        <div key={index} className="flex gap-1.5">
          <Input
            aria-label={`${label} key ${index + 1}`}
            placeholder="key"
            value={key}
            onChange={(e) => edit(index, [e.target.value, val])}
          />
          <Input
            aria-label={`${label} value ${index + 1}`}
            placeholder="value"
            value={val}
            onChange={(e) => edit(index, [key, e.target.value])}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${label} entry ${index + 1}`}
            onClick={() => update(rows.filter((_, i) => i !== index))}
          >
            ×
          </Button>
        </div>
      ))}
      {hasDuplicateKeys(rows) && <ErrorText>Duplicate key</ErrorText>}
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => update([...rows, ['', '']])}
      >
        Add {label} entry
      </Button>
    </fieldset>
  )
}

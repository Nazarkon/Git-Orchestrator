import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { TriggerConfig } from '@/workflow/types'
import { useWorkflowStore } from '@/workflow/useWorkflowStore'
import { ErrorText, Field } from './Field'
import { parseList } from './parseList'

const DEFAULT_CRON = '0 0 * * *'

const parseCrons = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((cron) => ({ cron }))

/** An empty filter is omitted: `branches: []` would mean something else in YAML. */
const branchFilter = (branches: string[]) => (branches.length ? { branches } : {})

function EventToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <Label>
      <Checkbox checked={checked} onCheckedChange={onChange} />
      {label}
    </Label>
  )
}

/** Keeps the raw text while typing, so separators are not eaten by parsing. */
function BranchesInput({
  event,
  branches,
  onChange,
}: {
  event: string
  branches: string[] | undefined
  onChange: (branches: string[]) => void
}) {
  const [text, setText] = useState(branches?.join(', ') ?? '')
  return (
    <Field label={`${event} branches`}>
      {(id) => (
        <Input
          id={id}
          placeholder="all branches"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            onChange(parseList(e.target.value))
          }}
        />
      )}
    </Field>
  )
}

function ScheduleInput({
  schedule,
  onChange,
}: {
  schedule: { cron: string }[]
  onChange: (schedule: { cron: string }[]) => void
}) {
  const [text, setText] = useState(schedule.map((s) => s.cron).join('\n'))
  const crons = parseCrons(text)
  return (
    <>
      <Field label="cron, one per line">
        {(id) => (
          <Textarea
            id={id}
            className="font-mono"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              const next = parseCrons(e.target.value)
              if (next.length) onChange(next)
            }}
          />
        )}
      </Field>
      {crons.length === 0 && <ErrorText>Enter at least one cron, or uncheck schedule</ErrorText>}
    </>
  )
}

export function TriggerForm() {
  const trigger = useWorkflowStore((s) => s.trigger)
  const [error, setError] = useState<string | null>(null)

  const apply = (patch: Partial<TriggerConfig>) => {
    // Events set to undefined are dropped rather than stored as empty keys.
    const next = Object.fromEntries(
      Object.entries({ ...trigger, ...patch }).filter(([, value]) => value !== undefined),
    ) as TriggerConfig
    const result = useWorkflowStore.getState().setTrigger(next)
    setError(result.ok ? null : result.error)
  }

  const { push, pullRequest, workflowDispatch, schedule } = trigger

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-semibold">Trigger</h2>
      <EventToggle
        label="push"
        checked={push !== undefined}
        onChange={(on) => apply({ push: on ? {} : undefined })}
      />
      {push && (
        <BranchesInput
          event="push"
          branches={push.branches}
          onChange={(b) => apply({ push: branchFilter(b) })}
        />
      )}
      <EventToggle
        label="pull_request"
        checked={pullRequest !== undefined}
        onChange={(on) => apply({ pullRequest: on ? {} : undefined })}
      />
      {pullRequest && (
        <BranchesInput
          event="pull_request"
          branches={pullRequest.branches}
          onChange={(b) => apply({ pullRequest: branchFilter(b) })}
        />
      )}
      <EventToggle
        label="workflow_dispatch"
        checked={workflowDispatch === true}
        onChange={(on) => apply({ workflowDispatch: on || undefined })}
      />
      <EventToggle
        label="schedule"
        checked={(schedule?.length ?? 0) > 0}
        onChange={(on) => apply({ schedule: on ? [{ cron: DEFAULT_CRON }] : undefined })}
      />
      {schedule && schedule.length > 0 && (
        <ScheduleInput schedule={schedule} onChange={(s) => apply({ schedule: s })} />
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  )
}

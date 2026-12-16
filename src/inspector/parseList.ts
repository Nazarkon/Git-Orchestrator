/** Splits comma-separated input, trimming entries and dropping empty ones. */
export function parseList(input: string): string[] {
  return input
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

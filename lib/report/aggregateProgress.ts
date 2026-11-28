import type { ChartRow, ProgressRow, ViewMode } from "@/types/report"

function formatWeek(dateText: string) {
  const date = new Date(dateText)
  return `${date.getUTCDate()} ${date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })} ${date.getUTCFullYear()}`
}

function formatMonth(dateText: string) {
  const date = new Date(dateText)

  return date.toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

function getLabel(dateText: string, mode: ViewMode) {
  return mode === "weekly" ? formatWeek(dateText) : formatMonth(dateText)
}

export function getMonthlyRows(rows: ProgressRow[]): ProgressRow[] {
  const map = new Map<string, ProgressRow>()

  rows.forEach((row) => {
    const key = row.week_start.slice(0, 7)
    const existing = map.get(key)

    if (!existing || row.week_start > existing.week_start) {
      map.set(key, row)
    }
  })

  return Array.from(map.values()).sort((a, b) =>
    a.week_start.localeCompare(b.week_start)
  )
}

export function getBaseRows(rows: ProgressRow[], mode: ViewMode): ProgressRow[] {
  const source = mode === "weekly" ? rows : getMonthlyRows(rows)

  return [...source].sort((a, b) => a.week_start.localeCompare(b.week_start))
}

export function getCutoffOptions(rows: ProgressRow[], mode: ViewMode) {
  return getBaseRows(rows, mode).map((row) => ({
    value: row.week_start,
    label: getLabel(row.week_start, mode),
  }))
}

export function buildChartRows(
  rows: ProgressRow[],
  mode: ViewMode,
  cutoffDate: string
): ChartRow[] {
  if (!cutoffDate) return []

  const baseRows = getBaseRows(rows, mode)

  return baseRows.map((row) => ({
    date: row.week_start,
    label: getLabel(row.week_start, mode),
    plan: row.plan,
    actual: row.week_start <= cutoffDate ? row.actual : null,
  }))
}

export function buildTableRows(
  rows: ProgressRow[],
  mode: ViewMode,
  cutoffDate: string
): ChartRow[] {
  if (!cutoffDate) return []

  const baseRows = getBaseRows(rows, mode)

  return baseRows
    .filter((row) => row.week_start <= cutoffDate)
    .map((row) => ({
      date: row.week_start,
      label: getLabel(row.week_start, mode),
      plan: row.plan,
      actual: row.actual,
    }))
}

export function defaultCutoff(rows: ProgressRow[], today = new Date().toISOString().slice(0, 10)) {
  const sorted = getBaseRows(rows, "weekly")
  const actual = sorted.filter(r => r.actual !== null && Number.isFinite(r.actual))
  if (actual.length) return actual.at(-1)!.week_start
  const plan = sorted.filter(r => r.plan !== null && Number.isFinite(r.plan))
  return plan.filter(r => r.week_start <= today).at(-1)?.week_start ?? plan[0]?.week_start ?? sorted[0]?.week_start ?? ""
}
export function transitionCutoff(rows: ProgressRow[], mode: ViewMode, selected: string) {
  const base = getBaseRows(rows, mode)
  if (base.some(r => r.week_start === selected)) return selected
  return base.find(r => r.week_start.slice(0, 7) === selected.slice(0, 7))?.week_start
    ?? base.filter(r => r.week_start <= selected).at(-1)?.week_start ?? base[0]?.week_start ?? ""
}

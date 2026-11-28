import { actualObservation, earnedSchedule } from "./earnedSchedule"
import type { KpiResult, ProgressRow } from "@/types/report"
export function calculateKpi(row: ProgressRow | null, rows: ProgressRow[] = row ? [row] : []): KpiResult | null {
  if (!row) return null
  const valid = (n: number | null) => n !== null && Number.isFinite(n) && n >= 0 && n <= 100.0001 ? n : null
  const observation = actualObservation(rows, row.week_start)
  const plan = valid(row.plan), actual = valid(observation?.actual ?? null)
  const variance = plan !== null && actual !== null ? actual - plan : null
  const days = earnedSchedule(rows, actual, row.week_start)
  return { plan, actual, variance, days, actualDate: observation?.week_start ?? null, status: variance === null ? null : variance >= 0 ? "Ahead" : "Delay" }
}

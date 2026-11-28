export type ViewMode = "weekly" | "monthly"

export type ProgressRow = {
  project_start: string
  project_finish: string
  week_start: string
  plan: number | null
  actual: number | null
}

export type ChartRow = {
  date: string
  label: string
  plan: number | null
  actual: number | null
}

export type KpiResult = {
  actualDate?: string | null
  plan: number | null
  actual: number | null
  variance: number | null
  days: number | null
  status: "Ahead" | "Delay" | null
}

export type ActivityType = "P" | "A"

export type ActivityRow = {
  kind?: "project" | "wbs" | "activity"
  wbs: string
  activity: string
  amount: number
  type: ActivityType
  originalProgress: number | null
  weeks: {
    date: string
    value: number | null
  }[]
}

export type ActivityTableRow = {
  kind?: "project" | "wbs" | "activity"
  wbs: string
  activity: string
  amount: number | null
  type: ActivityType
  total: number
  progress: number | null
}

export type ProgressEntity = {
  key: string
  kind: "project" | "wbs" | "activity"
  parent: string | null
  level: number
  id: string | null
  wbs: string
  activity: string
  start: string | null
  finish: string | null
  amount: number
  source: "Main" | "Create snapshot" | "Legacy snapshot"
  dates: string[]
  plan: (number | null)[]
  actual: (number | null)[]
}
export type MonitoringRow = ProgressEntity & {
  actualDate: string | null
  planAtCutoff: number | null
  actualAtCutoff: number | null
  variance: number | null
  status: string
}

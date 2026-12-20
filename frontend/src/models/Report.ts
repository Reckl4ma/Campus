export interface ReportOptions {
  n: number
  employee: number | null
  min: number
  cpus: number[]
  low: number
  start: number
  end: number
  from?: string
  to?: string
}

// Набор колонок зависит от выбранного отчёта.
export interface ReportRow {
  [column: string]: string | number | undefined
  id_employee?: number
  id_computer?: number
  id_room?: number
  total?: number
  amount?: number
  yr?: number
}

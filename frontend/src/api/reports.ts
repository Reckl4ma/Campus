import { request } from './client'
import type { ReportRow, ReportOptions } from '@/models/Report'
export const getReport = ({ n, ...options }: ReportOptions) =>
  request<ReportRow[]>('reports/' + n, 'POST', options)

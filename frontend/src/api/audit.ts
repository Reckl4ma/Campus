import { request } from './client'
import type { AuditEntry, AuditFilter } from '@/models/Catalog'
export const getAudit = (filter: AuditFilter) => request<AuditEntry[]>('audit/search', 'POST', filter)

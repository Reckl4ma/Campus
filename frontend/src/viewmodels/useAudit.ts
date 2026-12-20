import { computed, ref, watch } from 'vue'
import { getAudit } from '@/api/audit'
import { message } from '@/api/client'
import { modal, revision, notify, titles } from './state'
import type { AuditEntry, AuditFilter } from '@/models/Catalog'

export function useAudit() {
  const filters = ref<AuditFilter>({ page: 0, table: null, op: null })
  const ops = { INSERT: 'Добавление', UPDATE: 'Изменение', DELETE: 'Удаление' }
  const cols = {
    event_time: 'Дата и время',
    app_login: 'Логин',
    database_user: 'Роль БД',
    table_name: 'Таблица',
    operation: 'Операция'
  }
  const loaded = ref<AuditEntry[]>([])
  const rows = computed(() => loaded.value.slice(0, 50))
  const busy = ref(false)
  function open(row: AuditEntry) {
    modal.value = { type: 'audit', row }
  }
  function format(k: string, r: AuditEntry) {
    if (k === 'event_time') return new Date(r.event_time).toLocaleString('ru-RU')
    if (k === 'table_name') return titles[r.table_name] || r.table_name
    if (k === 'operation') return ops[r.operation]
    return r[k as keyof AuditEntry] ?? '—'
  }
  watch(
    [revision, filters],
    async (_, __, cleanup) => {
      let current = true
      cleanup(() => (current = false))
      busy.value = true
      try {
        const data = await getAudit(filters.value)
        if (current) loaded.value = data
      } catch (e) {
        if (current) {
          loaded.value = []
          notify(message(e))
        }
      } finally {
        if (current) busy.value = false
      }
    },
    { immediate: true, deep: true }
  )
  return { rows, cols, format, filters, busy, loaded, open, titles, ops }
}

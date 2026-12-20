import { ref, computed, watch } from 'vue'
import { catalogs } from '@/models/fields'
import type { CatalogRow } from '@/models/Catalog'
import { edit, db, date, money, label, navigate } from './state'

export function useCatalogs(args: string) {
  const term = ref('')
  const requested = new URLSearchParams(args).get('tab') ?? ''
  const tab = ref(Object.hasOwn(catalogs, requested) ? requested : 'employee')
  const cols = computed(() => ({ ['id_' + tab.value]: '№', ...catalogs[tab.value][1] }))
  watch(tab, (name) => {
    term.value = ''
    navigate('catalogs?tab=' + name)
  })
  function format(key: string, row: CatalogRow) {
    const value = row[key]
    if (key === 'purchase_date') return date(String(value))
    if (key === 'price') return money(Number(value))
    if (key.startsWith('id_') && key !== 'id_' + tab.value) return label(key.slice(3), value)
    return value ?? '—'
  }
  const rows = computed(() =>
    db.value[tab.value].filter((row) =>
      Object.keys(cols.value).some((k) =>
        String(format(k, row)).toLowerCase().includes(term.value.trim().toLowerCase())
      )
    )
  )

  return { term, tab, cols, rows, edit, format, catalogs, db }
}

import { computed, ref } from 'vue'
import type { Component } from 'vue'
import { Map, Monitor, ChartColumn, BookOpen, Users, History } from 'lucide-vue-next'
import { admin, modal } from '@/viewmodels/state'

export const pages: Record<string, [string, Component]> = {
  plan: ['План этажа', Map],
  computers: ['Компьютеры', Monitor],
  reports: ['Отчёты', ChartColumn],
  catalogs: ['Справочники', BookOpen],
  users: ['Пользователи', Users],
  audit: ['Журнал изменений', History]
}
export const route = ref('plan')
export const args = ref('')
export const managing = computed(() => ['catalogs', 'users', 'audit'].includes(route.value))
export function syncRoute() {
  const [name, query] = location.hash.slice(1).split('?')
  const allowed = ['plan', 'computers', 'reports'].includes(name) || admin.value
  route.value = Object.hasOwn(pages, name) && allowed ? name : 'plan'
  args.value = query || ''
  modal.value = null
  document.title = pages[route.value][0] + ' · Кампус НовГУ'
  window.scrollTo(0, 0)
}

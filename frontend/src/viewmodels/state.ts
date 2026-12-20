import { getCatalogs } from '@/api/catalogs'
import type { User, Room, Catalogs, Field } from '@/models/Catalog'
import { ref, computed } from 'vue'
import { catalogs } from '@/models/fields'
// На плане третьего этажа корпуса 3 аудитории 3301–3320 обозначены номерами 1–20.
export function planNumber({ building, floor, room_number }: Room) {
  if (building !== '3' || floor !== 3 || !/^33\d{2}$/.test(room_number)) return null
  const number = Number(room_number.slice(2))
  return number >= 1 && number <= 20 ? number : null
}
export type Dialog = {
  type: 'audit' | 'card' | 'edit'
  kind?: string
  id?: number
  row?: object
  saving?: boolean
}

export const user = ref<User | null>(null)
export const admin = computed(() => user.value?.role === 'администратор')
export const modal = ref<Dialog | null>(null)
export const db = ref<Catalogs>(emptyCatalogs())
export const currentRoom = ref<number | null>(null)
export const toast = ref('')
export const revision = ref(0)

function emptyCatalogs() {
  return Object.fromEntries(
    [...Object.keys(catalogs), 'rooms', 'disks'].map((key) => [key, []])
  ) as unknown as Catalogs
}
export function clearSession() {
  user.value = null
  modal.value = null
  db.value = emptyCatalogs()
  currentRoom.value = null
}
window.addEventListener('session-ended', clearSession)

let timer: ReturnType<typeof setTimeout>
export function notify(s: string) {
  clearTimeout(timer)
  toast.value = s
  timer = setTimeout(() => (toast.value = ''), 4000)
}
export async function refresh() {
  db.value = await getCatalogs()
  revision.value++
}
export const money = (n: number | string) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(n)) + ' ₽'
export const date = (v: string) => v?.split('-').reverse().join('.')
export const pc = (n: number) => 'ПК-' + String(n).padStart(3, '0')
export const count = (n: number) =>
  n +
  ' ' +
  (n % 100 >= 11 && n % 100 <= 14
    ? 'компьютеров'
    : n % 10 === 1
      ? 'компьютер'
      : [2, 3, 4].includes(n % 10)
        ? 'компьютера'
        : 'компьютеров')
export const shortName = (s: string) =>
  s
    ?.trim()
    .split(/\s+/)
    .map((w, i) => (i ? w.slice(0, 1) + '.' : w))
    .join(' ')
export const get = (t: string, id: Field) => db.value[t]?.find((r) => r['id_' + t] === Number(id))
export function label(t: string, id: Field): string {
  const r = get(t, id)
  if (!r) return '—'
  switch (t) {
    case 'employee':
      return [r.last_name, r.first_name, r.patronymic].join(' ')
    case 'room':
      return String(r.room_number)
    case 'assembly':
      return (
        '№ ' +
        id +
        ' · ' +
        label('processor', r.id_processor) +
        ' · ' +
        label('ram', r.id_ram).split(' · ')[0] +
        ' · ' +
        date(String(r.purchase_date))
      )
    case 'model':
      return r.manufacturer + ' ' + r.model
    case 'ram':
      return (
        Number(r.module_capacity) * Number(r.module_count) +
        ' ГБ ' +
        r.memory_type +
        ' · ' +
        label('model', r.id_model)
      )
    case 'processor':
    case 'graphics_adapter':
      return label('model', r.id_model)
    case 'storage_drive':
      return label('model', r.id_model) + ' · ' + r.capacity + ' ГБ'
    case 'application':
      return String(r.name) + ' ' + r.version
    case 'operating_system':
      return [r.name, r.edition, r.version, r.architecture, '(' + r.build_number + ')'].join(' ')
    default:
      return String(r.name)
  }
}
export const titles: Record<string, string> = {
  ...Object.fromEntries(Object.entries(catalogs).map(([k, v]) => [k, v[0]])),
  computer: 'Компьютеры',
  assembly_storage: 'Диски в сборке',
  installed_applications: 'Установленное ПО'
}
export const card = (id: number) => (modal.value = { type: 'card', id })
export const edit = (
  kind: string,
  row: object = {},
  id = (row as Record<string, number>)['id_' + kind]
) => (modal.value = { type: 'edit', kind, row, id })

export const navigate = (hash: string) => {
  if (location.hash === '#' + hash) window.dispatchEvent(new Event('hashchange'))
  else location.hash = hash
}
export function csv(name: string, headers: string[], rows: unknown[][]) {
  const line = (row: unknown[]) =>
    row
      .map((cell) => {
        let s = String(cell ?? '')
        if (/^[=+@\-\t\r]/.test(s)) s = "'" + s
        return '"' + s.replaceAll('"', '""') + '"'
      })
      .join(';')
  const blob = new Blob(['\ufeff' + [headers, ...rows].map(line).join('\r\n')], {
    type: 'text/csv;charset=utf-8'
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

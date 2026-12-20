import { computed, ref, watch } from 'vue'

import {
  db,
  admin,
  edit,
  card,
  pc,
  shortName,
  date,
  money,
  revision,
  csv,
  count
} from '@/viewmodels/state'

import { message } from '@/api/client'
import { findComputers } from '@/api/computers'
import type { Computer, ComputerFilter } from '@/models/Computer'

export function useComputers(args: string) {
  const defaults = (): ComputerFilter => ({
    room: null,
    employee: null,
    cpu: null,
    os: null,
    memory: null,
    type: null,
    apps: [],
    mode: 'any',
    text: ''
  })
  const f = ref(defaults()),
    advanced = ref(false),
    rows = ref<Computer[]>([]),
    busy = ref(false),
    error = ref('')
  const room = Number(new URLSearchParams(args).get('room'))
  if (db.value.rooms.some((x) => x.id_room === room)) f.value.room = room
  const cols = {
    id_computer: 'Компьютер',
    room_number: 'Аудитория',
    processor: 'Процессор',
    ram_capacity: 'ОЗУ',
    operating_system: 'ОС',
    employee: 'Ответственный',
    purchase_date: 'Дата покупки',
    price: 'Стоимость'
  }
  const extra = computed(
    () =>
      ['cpu', 'os', 'memory', 'type', 'min', 'max', 'capacity', 'from', 'to'].filter(
        (k) => f.value[k as keyof ComputerFilter] != null && f.value[k as keyof ComputerFilter] !== ''
      ).length + (f.value.apps.length || f.value.mode === 'empty' ? 1 : 0)
  )
  function format(k: string, r: Computer) {
    return (
      (
        {
          id_computer: pc(r.id_computer),
          employee: shortName(r.employee),
          purchase_date: date(r.purchase_date),
          ram_capacity: r.ram_capacity + ' ГБ',
          price: money(r.price)
        } as Record<string, string>
      )[k] ?? r[k as keyof Computer]
    )
  }
  function download() {
    csv(
      'Компьютеры',
      Object.values(cols),
      rows.value.map((r) => Object.keys(cols).map((k) => format(k, r)))
    )
  }
  let seq = 0
  watch(
    [f, revision],
    (_, __, cleanup) => {
      const n = ++seq
      busy.value = true
      const timer = setTimeout(async () => {
        try {
          const data = await findComputers(f.value)
          if (seq === n) {
            rows.value = data
            error.value = ''
          }
        } catch (e) {
          if (n === seq) {
            error.value = message(e)
            rows.value = []
          }
        } finally {
          if (seq === n) busy.value = false
        }
      }, 160)
      cleanup(() => clearTimeout(timer))
    },
    { deep: true, immediate: true }
  )
  const print = () => window.print()
  return {
    defaults,
    f,
    advanced,
    rows,
    busy,
    error,
    cols,
    extra,
    format,
    download,
    print,
    admin,
    edit,
    card,
    pc,
    count
  }
}

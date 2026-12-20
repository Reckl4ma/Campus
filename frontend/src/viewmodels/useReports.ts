import { ref, computed, watch } from 'vue'

import { card, money, pc, date, revision, csv, db, label, navigate } from '@/viewmodels/state'

import { message } from '@/api/client'
import { getReport } from '@/api/reports'
import type { ReportRow, ReportOptions } from '@/models/Report'

export function useReports() {
  const year = new Date().getFullYear()
  const groups = {
    0: 'Аудитории',
    5: 'Ответственные',
    8: 'Модернизация',
    9: 'Оснащённость',
    10: 'Закупки'
  }
  const reports: Record<number, [string, Record<string, string>]> = {
    0: [
      'Стоимость техники по аудиториям',
      { room_number: 'Аудитория', computer_count: 'Количество ПК', total_cost: 'Общая стоимость' }
    ],
    5: [
      'Техника по ответственным сотрудникам',
      {
        employee: 'Сотрудник',
        id_computer: 'Компьютер',
        room_number: 'Аудитория',
        price: 'Стоимость ПК'
      }
    ],
    8: [
      'Потребность в модернизации',
      {
        id_computer: 'Компьютер',
        room_number: 'Аудитория',
        purchase_date: 'Дата покупки',
        processor: 'Процессор',
        ram_capacity: 'ОЗУ',
        action: 'Рекомендация'
      }
    ],
    2: [
      'Компьютеры старше пяти лет',
      {
        room_number: 'Аудитория',
        priority: 'Приоритет в аудитории',
        id_computer: 'Компьютер',
        purchase_date: 'Дата покупки',
        years: 'Срок службы',
        price: 'Стоимость'
      }
    ],
    9: [
      'Оснащённость аудиторий по объёму ОЗУ',
      {
        room_number: 'Аудитория',
        low: 'До 8 ГБ',
        medium: 'Свыше 8 до 16 ГБ',
        high: 'Свыше 16 ГБ',
        total: 'Всего ПК'
      }
    ],
    10: [
      'Приобретение техники по годам',
      { yr: 'Год', total: 'Количество ПК', amount: 'Общая стоимость' }
    ],
    3: [
      'Компьютеры за период',
      {
        purchase_date: 'Дата покупки',
        id_computer: 'Компьютер',
        room_number: 'Аудитория',
        employee: 'Ответственный',
        price: 'Стоимость'
      }
    ]
  }
  const f = ref<ReportOptions>({
    n: 0,
    employee: null,
    min: 16,
    cpus: [],
    low: 0,
    start: Math.min(year, ...db.value.assembly.map((a) => +a.purchase_date.slice(0, 4))),
    end: year
  })
  const group = computed(() => (({ 2: 8, 3: 10 }) as Record<number, number>)[f.value.n] ?? f.value.n)
  const rows = ref<ReportRow[]>([]),
    busy = ref(false),
    error = ref('')
  const report = computed(() => reports[f.value.n])
  const today = new Date().toLocaleDateString('ru-RU')
  const local = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  function period(mode: number) {
    const now = new Date(),
      start = new Date()
    if (mode === 1) start.setMonth(0, 1)
    else {
      start.setFullYear(year - 5)
      if (start.getMonth() !== now.getMonth()) start.setDate(0)
    }
    f.value.from = local(start)
    f.value.to = local(now)
  }
  period(5)
  const format = (k: string, r: ReportRow) => {
    if (['total_cost', 'amount', 'price'].includes(k)) return money(Number(r[k]))
    if (k === 'years') return r.years + ' г. ' + r.months + ' мес.'
    if (k === 'id_computer') return pc(Number(r[k]))
    if (k === 'ram_capacity') return r[k] + ' ГБ'
    if (k === 'purchase_date') return date(String(r[k]))
    return r[k]
  }
  const employees = computed(() => [...new Map(rows.value.map((r) => [r.id_employee, r])).values()])
  const summary = computed(() => {
    const n = f.value.n
    const sum = (k: string) => rows.value.reduce((acc, r) => acc + Number(r[k]), 0)
    return [
      ([9, 10].includes(n) ? sum('total') : n === 0 ? sum('computer_count') : rows.value.length) + ' ПК',
      n === 8
        ? 'К замене: ' + rows.value.filter((r) => r.action === 'Замена').length
        : n === 9
          ? 'До 8 ГБ: ' + sum('low')
          : money(sum(n === 0 ? 'total_cost' : n === 10 ? 'amount' : 'price'))
    ]
  })
  const max = computed(() => Math.max(1, ...rows.value.map((r) => r.total ?? 0)))
  function open(r: ReportRow) {
    if (r.id_computer) card(r.id_computer)
    else if (r.id_room) navigate('computers?room=' + r.id_room)
  }
  let seq = 0
  watch(
    [f, revision],
    async () => {
      const token = ++seq
      error.value = ''
      busy.value = true
      rows.value = []
      try {
        const data = await getReport(f.value)
        if (token === seq) rows.value = data
      } catch (e) {
        if (token === seq) error.value = message(e)
      } finally {
        if (token === seq) busy.value = false
      }
    },
    { deep: true, immediate: true }
  )
  function download() {
    const [title, cols] = report.value
    csv(
      title,
      Object.values(cols),
      rows.value.map((r) => Object.keys(cols).map((k) => format(k, r)))
    )
  }
  const print = () => window.print()
  return {
    groups,
    report,
    f,
    group,
    rows,
    busy,
    error,
    period,
    format,
    summary,
    download,
    print,
    today,
    employees,
    max,
    open,
    db,
    label,
    money
  }
}

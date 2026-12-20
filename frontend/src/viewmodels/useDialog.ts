import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  db,
  user,
  admin,
  edit,
  modal,
  label,
  money,
  date,
  pc,
  notify,
  refresh,
  titles,
  clearSession
} from './state'
import { catalogs, pcFields, numeric, choices } from '@/models/fields'
import type { AuditEntry, Drive, CatalogRow } from '@/models/Catalog'
import type { ComputerCard } from '@/models/Computer'
import { getComputer, saveComputer } from '@/api/computers'
import { saveAssembly } from '@/api/assemblies'
import { saveUser } from '@/api/users'
import { saveEntry, remove as removeEntry } from '@/api/catalogs'
import { message } from '@/api/client'

export function useDialog() {
  const m = modal.value!,
    kind = m.kind ?? ''
  const userForm = kind === 'user',
    isPC = kind === 'computer'
  const self = userForm && m.id === user.value?.id_user
  const fields: Record<string, string> = isPC ? pcFields : catalogs[kind]?.[1] || {}
  // В новой базе подсказываем, с каких справочников начать.
  const missing = computed(() => {
    const required = new Set<string>()
    function collect(table: string) {
      if (required.has(table) || db.value[table].length) return
      for (const key of Object.keys(catalogs[table][1])) {
        if (key.startsWith('id_')) collect(key.slice(3))
      }
      if (table === 'assembly') collect('storage_drive')
      required.add(table)
    }
    for (const key of Object.keys(fields)) {
      if (key.startsWith('id_')) collect(key.slice(3))
    }
    if (kind === 'assembly') collect('storage_drive')
    return [...required]
  })
  const row = ref<ComputerCard | null>(null)
  const audit = m.row as AuditEntry
  const values = m.row as Partial<ComputerCard> | undefined
  const v = ref<CatalogRow>({})
  for (const [key, value] of Object.entries(m.row ?? {})) {
    if (value === null || typeof value === 'string' || typeof value === 'number') v.value[key] = value
  }
  const apps = ref(values?.software?.map((app) => app.id_application) ?? [])
  const disks = ref<Drive[]>([])
  for (const k of Object.keys(fields))
    if (v.value[k] === undefined) v.value[k] = k.startsWith('id_') ? null : (choices[k]?.[0] ?? '')
  if (kind === 'assembly') {
    disks.value = db.value.disks.filter((x) => x.id_assembly === m.id).map((x) => ({ ...x }))
    if (!disks.value.length) disks.value.push({ id_storage_drive: null, quantity: 1 })
  }
  if (userForm) v.value.role ??= 'пользователь'
  const cardInfo = computed<[string, Record<string, string>][]>(() => {
    const r = row.value!
    return [
      [
        'Учёт',
        {
          Аудитория: r.room_number,
          Ответственный: r.employee,
          Приобретён: date(r.purchase_date),
          Стоимость: money(r.price)
        }
      ],
      [
        'Сборка № ' + r.id_assembly,
        {
          Процессор: r.processor,
          'Ядра / потоки': r.core_count + ' / ' + r.thread_count + ' · ' + r.base_frequency + ' ГГц',
          ОЗУ:
            r.ram_capacity +
            ' ГБ ' +
            r.memory_type +
            ' (' +
            r.module_count +
            ' × ' +
            r.module_capacity +
            ' ГБ)',
          'Модель памяти': r.ram_model,
          Видеокарта: r.graphics_adapter,
          Графика: r.graphics_adapter_type + (r.video_memory ? ' · ' + r.video_memory + ' ГБ' : ''),
          Накопители: r.storage_drives || 'Не указаны'
        }
      ],
      [
        'Программное обеспечение',
        {
          Система: r.operating_system + ' ' + r.os_edition + ' ' + r.os_version + ' ' + r.architecture,
          'Сборка ОС': r.os_build_number
        }
      ]
    ]
  })
  const names: Record<string, string> = {
    computer: 'компьютер',
    user: 'пользователя',
    room: 'аудиторию',
    employee: 'сотрудника',
    assembly: 'сборку',
    processor: 'процессор',
    ram: 'память',
    graphics_adapter: 'видеоадаптер',
    storage_drive: 'накопитель',
    manufacturer: 'производителя',
    model: 'модель',
    operating_system: 'ОС',
    application: 'приложение'
  }
  const title = computed(
    () =>
      ({
        card: pc(m.id!),
        audit: 'Запись № ' + audit?.id_entry,
        edit: (m.id ? 'Изменить ' : 'Добавить ') + names[kind]
      })[m.type]
  )
  const auditKeys = computed(() => [
    ...new Set([...Object.keys(audit.old_data || {}), ...Object.keys(audit.new_data || {})])
  ])
  const auditNames = {
    ...Object.assign({}, ...Object.values(catalogs).map((x) => x[1])),
    ...pcFields,
    id_application: 'Приложение',
    id_computer: 'Компьютер',
    id_storage_drive: 'Накопитель',
    quantity: 'Количество',
    name: 'Название'
  }
  const error = ref(''),
    busy = ref(false),
    confirm = ref(false),
    dialog = ref<HTMLDialogElement | null>(null)
  const close = () => {
    if (!m.saving) modal.value = null
  }
  async function submit(remove = false) {
    if (busy.value || (!remove && confirm.value)) return
    error.value = ''
    busy.value = m.saving = true
    try {
      const data = v.value
      if (remove) {
        await removeEntry(kind, m.id!)
      } else if (userForm) {
        await saveUser(m.id, {
          login: String(data.login),
          role: data.role === 'администратор' ? 'администратор' : 'пользователь',
          password: data.password ? String(data.password) : undefined
        })
      } else if (isPC) {
        await saveComputer(m.id, {
          id_room: Number(data.id_room),
          id_employee: Number(data.id_employee),
          id_assembly: Number(data.id_assembly),
          id_operating_system: Number(data.id_operating_system),
          apps: apps.value
        })
      } else if (kind === 'assembly') {
        await saveAssembly(m.id, {
          id_processor: Number(data.id_processor),
          id_ram: Number(data.id_ram),
          id_graphics_adapter: Number(data.id_graphics_adapter),
          price: Number(data.price),
          purchase_date: String(data.purchase_date),
          disks: disks.value
        })
      } else {
        await saveEntry(kind, m.id, data)
      }
      modal.value = null
      if (self && v.value.password) {
        clearSession()
        notify('Пароль изменён. Войдите заново.')
        return
      }
      notify(remove ? 'Запись удалена' : 'Данные сохранены')
      await refresh().catch(() => notify('Данные записаны. Обновите страницу для повторной загрузки.'))
    } catch (e) {
      error.value = message(e)
      confirm.value = false
    } finally {
      busy.value = m.saving = false
    }
  }
  onMounted(async () => {
    document.body.classList.add('locked')
    dialog.value!.showModal()
    if (m.type === 'card')
      try {
        row.value = await getComputer(m.id!)
      } catch (e) {
        error.value = message(e)
      }
  })
  onUnmounted(() => document.body.classList.remove('locked'))
  function askDelete() {
    confirm.value = true
    error.value = ''
  }
  return {
    m,
    kind,
    userForm,
    isPC,
    self,
    fields,
    missing,
    row,
    v,
    apps,
    disks,
    cardInfo,
    names,
    title,
    auditKeys,
    auditNames,
    error,
    busy,
    confirm,
    dialog,
    close,
    submit,
    askDelete,
    admin,
    edit,
    pc,
    label,
    choices,
    numeric,
    titles,
    audit
  }
}

// Подписи и порядок полей в справочниках и формах редактирования.
export const catalogs: Record<string, [string, Record<string, string>]> = {
  room: ['Аудитории', { building: 'Корпус', floor: 'Этаж', room_number: 'Номер' }],
  employee: ['Сотрудники', { last_name: 'Фамилия', first_name: 'Имя', patronymic: 'Отчество' }],
  assembly: [
    'Сборки',
    {
      id_processor: 'Процессор',
      id_ram: 'Оперативная память',
      id_graphics_adapter: 'Графика',
      price: 'Цена, ₽',
      purchase_date: 'Дата покупки'
    }
  ],
  processor: [
    'Процессоры',
    { id_model: 'Модель', core_count: 'Ядра', thread_count: 'Потоки', base_frequency: 'Частота, ГГц' }
  ],
  ram: [
    'Оперативная память',
    {
      id_model: 'Модель',
      memory_type: 'Тип памяти',
      module_count: 'Модулей',
      module_capacity: 'Объём модуля, ГБ'
    }
  ],
  graphics_adapter: [
    'Видеоадаптеры',
    { id_model: 'Модель', graphics_adapter_type: 'Тип адаптера', video_memory: 'Видеопамять, ГБ' }
  ],
  storage_drive: [
    'Накопители',
    { id_model: 'Модель', storage_type: 'Тип диска', capacity: 'Объём, ГБ' }
  ],
  manufacturer: ['Производители', { name: 'Название' }],
  model: ['Модели', { id_manufacturer: 'Производитель', model: 'Название модели' }],
  operating_system: [
    'Операционные системы',
    {
      name: 'Название',
      version: 'Версия',
      edition: 'Редакция',
      build_number: 'Сборка ОС',
      architecture: 'Архитектура'
    }
  ],
  application: ['Приложения', { name: 'Название', version: 'Версия' }]
}
export const pcFields = {
  id_room: 'Аудитория',
  id_employee: 'Ответственный',
  id_assembly: 'Сборка',
  id_operating_system: 'Операционная система'
}
export const choices: Record<string, string[]> = {
  memory_type: ['DDR3', 'DDR4', 'DDR5'],
  storage_type: ['SSD', 'HDD'],
  graphics_adapter_type: ['Встроенная', 'Дискретная'],
  role: ['пользователь', 'администратор']
}
export const numeric = [
  'core_count',
  'thread_count',
  'base_frequency',
  'price',
  'module_count',
  'module_capacity',
  'capacity',
  'video_memory',
  'floor'
]

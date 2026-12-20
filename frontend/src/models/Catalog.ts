export interface Room {
  building: string
  floor: number
  room_number: string
  id_room: number
  computer_count: number
  total_cost: number
}

export interface Drive {
  id_storage_drive: number | null
  quantity: number
}

export interface Assembly {
  id_processor: number
  id_ram: number
  id_graphics_adapter: number
  price: number
  purchase_date: string
  disks: Drive[]
}

export interface User {
  id_user: number
  login: string
  role: 'пользователь' | 'администратор'
}

export type Account = Omit<User, 'id_user'> & { password?: string }
export type Field = string | number | null
export type CatalogRow = Record<string, Field>
export type Catalogs = {
  rooms: Room[]
  disks: (Drive & { id_assembly: number })[]
  assembly: (Omit<Assembly, 'disks'> & { id_assembly: number })[]
  processor: { id_processor: number }[]
} & Record<string, CatalogRow[]>

export interface AuditFilter {
  page: number
  table: string | null
  op: string | null
  from?: string
  to?: string
}

export interface AuditEntry {
  id_entry: number
  table_name: string
  event_time: string
  database_user: string
  app_login: string | null
  operation: 'INSERT' | 'UPDATE' | 'DELETE'
  old_data: CatalogRow | null
  new_data: CatalogRow | null
}

export interface ComputerInput {
  id_room: number
  id_employee: number
  id_assembly: number
  id_operating_system: number
  apps: number[]
}

export interface RoomComputer {
  id_computer: number
  processor: string
  employee: string
  id_employee: number
  price: number
  ram_capacity: number
  operating_system: string
  app_count: number
}

export interface Computer extends Omit<RoomComputer, 'app_count'> {
  room_number: string
  purchase_date: string
  id_assembly: number
  id_room: number
  id_operating_system: number
  disk_total: number
}

export interface Application {
  id_application: number
  name: string
  version: string
}

export interface ComputerCard extends Omit<Computer, 'disk_total'> {
  software: Application[]
  base_frequency: number
  core_count: number
  thread_count: number
  memory_type: string
  module_count: number
  module_capacity: number
  ram_model: string
  graphics_adapter: string
  graphics_adapter_type: string
  video_memory: number
  storage_drives: string
  os_edition: string
  os_version: string
  os_build_number: string
  architecture: string
}

export interface ComputerFilter {
  text: string
  room: number | null
  employee: number | null
  cpu: number | null
  os: number | null
  memory: string | null
  type: string | null
  min?: number
  max?: number
  capacity?: number
  from?: string
  to?: string
  mode: 'any' | 'none' | 'empty' | 'all'
  apps: number[]
}

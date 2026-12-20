import { request, save } from './client'
import type {
  Application,
  Computer,
  ComputerCard,
  ComputerFilter,
  ComputerInput
} from '@/models/Computer'

export const findComputers = (filter: ComputerFilter) =>
  request<Computer[]>('computers/search', 'POST', filter)
export const getComputer = (id: number) => request<ComputerCard>('computers/' + id)
export const saveComputer = (id: number | undefined, input: ComputerInput) =>
  save('computers', id, input)
export const findApps = (text: string) =>
  request<Application[]>('applications?text=' + encodeURIComponent(text))

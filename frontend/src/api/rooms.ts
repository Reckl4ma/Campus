import { request } from './client'
import type { RoomComputer } from '@/models/Computer'
export const computersInRoom = (id: number) => request<RoomComputer[]>('rooms/' + id + '/computers')

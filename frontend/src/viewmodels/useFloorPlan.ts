import { ref, watch, computed, useTemplateRef } from 'vue'

import {
  db,
  currentRoom,
  planNumber,
  card,
  money,
  count,
  shortName,
  notify,
  pc,
  revision,
  admin,
  edit
} from '@/viewmodels/state'

import { message } from '@/api/client'
import { computersInRoom } from '@/api/rooms'
import type { RoomComputer } from '@/models/Computer'

export function useFloorPlan() {
  const list = ref(false),
    tiles = ref(true),
    pcs = ref<RoomComputer[]>([]),
    busy = ref(false),
    panel = useTemplateRef<HTMLElement>('panel')
  const rooms = computed(() => db.value.rooms),
    selected = computed(() => rooms.value.find((r) => r.id_room === currentRoom.value))
  const total = computed(() => rooms.value.reduce((sum, r) => sum + r.computer_count, 0))
  const people = computed(() => [...new Set(pcs.value.map((p) => p.employee))])
  watch(
    rooms,
    (rs) => {
      if (!selected.value)
        currentRoom.value = (rs.find((r) => r.computer_count) || rs[0])?.id_room ?? null
    },
    { immediate: true }
  )
  let seq = 0
  watch(
    [currentRoom, revision],
    async () => {
      const token = ++seq
      busy.value = true
      pcs.value = []
      try {
        const rows = selected.value ? await computersInRoom(selected.value.id_room) : []
        if (token === seq) pcs.value = rows
      } catch (e) {
        notify(message(e))
      } finally {
        if (token === seq) busy.value = false
      }
    },
    { immediate: true }
  )
  function choose(id: number) {
    currentRoom.value = id
    if (innerWidth <= 900) panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return {
    list,
    tiles,
    pcs,
    busy,
    rooms,
    selected,
    total,
    people,
    choose,
    currentRoom,
    card,
    money,
    count,
    shortName,
    pc,
    admin,
    edit,
    planNumber
  }
}

import { ref, computed, watch } from 'vue'
import { getUsers } from '@/api/users'
import { message } from '@/api/client'
import type { User } from '@/models/Catalog'
import { edit, notify, revision } from './state'

export function useUsers() {
  const term = ref('')
  const users = ref<User[]>([])
  const busy = ref(false)
  const rows = computed(() =>
    users.value.filter((u) =>
      (u.login + ' ' + u.role).toLowerCase().includes(term.value.trim().toLowerCase())
    )
  )
  function format(key: string, user: User) {
    return key === 'role' ? user.role[0].toUpperCase() + user.role.slice(1) : user.login
  }
  watch(
    revision,
    async () => {
      busy.value = true
      try {
        users.value = await getUsers()
      } catch (e) {
        notify(message(e))
      } finally {
        busy.value = false
      }
    },
    { immediate: true }
  )

  return { term, rows, busy, edit, format }
}

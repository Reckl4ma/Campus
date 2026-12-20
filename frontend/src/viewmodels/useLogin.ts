import { ref } from 'vue'
import { signIn } from '@/api/auth'
import { message } from '@/api/client'
import { user, refresh } from './state'

export function useLogin() {
  const login = ref('')
  const password = ref('')
  const visible = ref(false)
  const error = ref('')
  const busy = ref(false)

  async function submit() {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      const account = await signIn(login.value, password.value)
      await refresh()
      user.value = account
    } catch (e) {
      error.value = message(e)
    } finally {
      busy.value = false
    }
  }
  return { login, password, visible, error, busy, submit }
}

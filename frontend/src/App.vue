<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Settings2, ChevronDown, LogOut, Check, X, Menu } from 'lucide-vue-next'
import { session, signOut } from '@/api/auth'
import { message } from '@/api/client'
import { user, admin, refresh, notify, toast, modal, navigate, clearSession } from '@/viewmodels/state'
import { route, args, pages, managing, syncRoute } from '@/router'
import LoginView from '@/views/LoginView.vue'
import FloorPlanView from '@/views/FloorPlanView.vue'
import ComputersView from '@/views/ComputersView.vue'
import ReportsView from '@/views/ReportsView.vue'
import CatalogsView from '@/views/CatalogsView.vue'
import UsersView from '@/views/UsersView.vue'
import AuditView from '@/views/AuditView.vue'
import Dialogs from '@/components/forms/Dialogs.vue'

const open = ref('')
const mobile = ref(false)
const ready = ref(false)
function close() {
  open.value = ''
  mobile.value = false
}
function toggle(key: string) {
  open.value = open.value === key ? '' : key
}
function toggleMobile() {
  mobile.value = !mobile.value
  open.value = ''
}
function sync() {
  close()
  syncRoute()
}
watch(user, sync)
async function logout() {
  try {
    await signOut()
    clearSession()
    location.hash = ''
  } catch (e) {
    notify(message(e))
  }
}
function key(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close()
    if (!modal.value?.saving) modal.value = null
  }
}
onMounted(async () => {
  window.addEventListener('hashchange', sync)
  window.addEventListener('keydown', key)
  try {
    const account = await session()
    await refresh()
    user.value = account
  } catch (e) {
    if (message(e) !== 'Войдите в систему') notify(message(e))
  } finally {
    ready.value = true
  }
})
onUnmounted(() => {
  window.removeEventListener('hashchange', sync)
  window.removeEventListener('keydown', key)
})
</script>

<template>
  <svg width="0" height="0" style="position: absolute" aria-hidden="true">
    <symbol id="mark" viewBox="0 0 36 36">
      <path fill="#164dcc" d="M1 8 16.4 1v8.4L8 13.2v10.1l-7 3.3zM35 8 19.6 1v8.4l8.4 3.8v10.1l7 3.3z" />
      <path fill="#3977ef" d="M11 15.2 18 12l7 3.2v7.4L18 19.4l-7 3.2zM2.5 29 18 22l15.5 7L18 36z" />
    </symbol>
  </svg>
  <div v-if="!ready" class="wait">Загрузка…</div>
  <LoginView v-else-if="!user" />
  <div v-else class="shell" @click="close">
    <header>
      <div class="wrap bar">
        <a href="#plan" class="brand"
          ><svg><use href="#mark" /></svg>Кампус</a
        >
        <nav :class="{ mobile }">
          <a
            v-for="k in ['plan', 'computers', 'reports']"
            :href="'#' + k"
            :class="{ active: route === k }"
            @click.prevent="navigate(k)"
            :key="k"
            ><component :is="pages[k][1]" />{{ pages[k][0] }}</a
          >
          <div v-if="admin" class="popup">
            <button :class="{ active: managing }" @click.stop="toggle('manage')">
              <Settings2 />Управление<ChevronDown class="small" />
            </button>
            <div v-if="open === 'manage'" class="menu">
              <a
                v-for="k in ['catalogs', 'users', 'audit']"
                :key="k"
                :href="'#' + k"
                @click.prevent="navigate(k)"
                ><component :is="pages[k][1]" />{{ pages[k][0] }}</a
              >
            </div>
          </div>
        </nav>
        <div class="grow"></div>
        <div class="popup">
          <button class="account" @click.stop="toggle('account')" aria-label="Учётная запись">
            <i class="avatar">{{ user.login.slice(0, 1).toUpperCase() }}</i><span
              >{{ user.login }}<small>{{ admin ? 'Администратор' : 'Пользователь' }}</small></span
            ><ChevronDown class="small" />
          </button>
          <div class="menu right" v-if="open === 'account'">
            <strong>{{ user.login }}</strong><small>{{ user.role }}</small
            ><button @click="logout"><LogOut />Выйти</button>
          </div>
        </div>
        <button class="icon hamburger" @click.stop="toggleMobile" aria-label="Меню">
          <X v-if="mobile" /><Menu v-else />
        </button>
      </div>
    </header>
    <main class="wrap" :key="route + args">
      <FloorPlanView v-if="route === 'plan'" />
      <ComputersView v-else-if="route === 'computers'" :args="args" />
      <ReportsView v-else-if="route === 'reports'" />
      <CatalogsView v-else-if="route === 'catalogs'" :args="args" />
      <UsersView v-else-if="route === 'users'" />
      <AuditView v-else-if="route === 'audit'" />
    </main>
    <Dialogs v-if="modal" :key="modal.type + ':' + modal.id + ':' + modal.kind" />
  </div>
  <div role="status" v-if="toast" class="toast">
    <Check v-if="toast.includes('охранен')" />{{ toast }}<button @click="toast = ''"><X /></button>
  </div>
</template>

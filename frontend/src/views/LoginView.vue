<script setup lang="ts">
import { Eye, EyeOff, ArrowRight } from 'lucide-vue-next'
import Floor from '@/components/floor/Floor.vue'
import { useLogin } from '@/viewmodels/useLogin'
const { login, password, visible, error, busy, submit } = useLogin()
</script>

<template>
  <section class="login">
    <div class="access">
      <div class="brand">
        <svg><use href="#mark" /></svg>Кампус
      </div>
      <form @submit.prevent="submit">
        <h1>Вход в систему</h1>
        <p>Учёт компьютерной техники НовГУ</p>
        <label
          >Логин<input
            v-model.trim="login"
            required
            autocomplete="username"
            placeholder="Введите логин"
            autofocus
        /></label>
        <label
          >Пароль
          <div class="password">
            <input
              v-model="password"
              required
              :type="visible ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Введите пароль"
            /><button
              type="button"
              class="icon"
              @click="visible = !visible"
              :aria-label="visible ? 'Скрыть пароль' : 'Показать пароль'"
            >
              <EyeOff v-if="visible" /><Eye v-else />
            </button></div
        ></label>
        <div v-if="error" class="error" role="alert">{{ error }}</div>
        <button class="primary" :disabled="busy">{{ busy ? 'Вход…' : 'Войти' }}<ArrowRight /></button>
      </form>
      <small>Новгородский государственный университет<br />имени Ярослава Мудрого</small>
    </div>
    <div class="blueprintPage" aria-hidden="true">
      <div class="draft">
        <div class="draftTitle">Корпус 3<br /><span>Третий этаж</span></div>
        <Floor blueprint />
        <div class="scaleMarks"></div>
        <div class="draftCode">03 / 03</div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Application } from '@/models/Computer'
import { findApps } from '@/api/computers'
import { message } from '@/api/client'
import { ref, watch } from 'vue'
import { notify } from '@/viewmodels/state'
const ids = defineModel<number[]>()
const term = ref(''),
  results = ref<Application[]>([])
let seq = 0
watch(
  term,
  async (text) => {
    const n = ++seq
    try {
      const rows = await findApps(text)
      if (n === seq) results.value = rows
    } catch (e) {
      notify(message(e))
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="multi">
    <input type="search" v-model="term" placeholder="Поиск по названию программы" />
    <div class="checks">
      <label v-for="app in results" :key="app.id_application"
        ><input type="checkbox" v-model="ids" :value="app.id_application" />{{ app.name }}
        {{ app.version }}</label
      >
      <small v-if="!results.length">Приложения не найдены</small>
    </div>
  </div>
</template>

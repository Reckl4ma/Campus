<script setup lang="ts">
import { computed } from 'vue'
import { db, label } from '@/viewmodels/state'
defineProps<{ table: string; first?: string }>()
const value = defineModel<number | string | null>()
// Для required браузер распознаёт только пустую строку в первом option.
const selected = computed({
  get: () => value.value ?? '',
  set: (id) => (value.value = id === '' ? null : Number(id))
})
</script>

<template>
  <select v-model="selected">
    <option value="" :disabled="!first">{{ first || 'Выберите из списка' }}</option>
    <option v-for="r in db[table]" :key="Number(r['id_' + table])" :value="r['id_' + table]">
      {{ label(table, r['id_' + table]) }}
    </option>
  </select>
</template>

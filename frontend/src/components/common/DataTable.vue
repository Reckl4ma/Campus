<script setup lang="ts" generic="T extends object">
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-vue-next'
const props = defineProps<{
  cols: Record<string, string>
  rows: T[]
  format?: (key: string, row: T) => unknown
  clickable?: boolean
  empty?: string
}>()
defineEmits<{ select: [row: T] }>()
const key = ref(''),
  direction = ref(1)
function sort(k: string) {
  direction.value = k === key.value ? -direction.value : 1
  key.value = k
}
const sorted = computed(() =>
  !key.value
    ? props.rows
    : [...props.rows].sort((a, b) => {
        const x = a[key.value as keyof T],
          y = b[key.value as keyof T]
        return (
          direction.value *
          (x !== '' && y !== '' && isFinite(Number(x)) && isFinite(Number(y))
            ? Number(x) - Number(y)
            : String(x).localeCompare(String(y), 'ru', { numeric: true }))
        )
      })
)
</script>

<template>
  <div class="tableScroll">
    <table>
      <thead>
        <tr>
          <th
            v-for="(label, k) in cols"
            :key="k"
            :aria-sort="key === k ? (direction === 1 ? 'ascending' : 'descending') : 'none'"
          >
            <button @click="sort(k)">
              {{ label
              }}<component :is="key !== k ? ArrowUpDown : direction === 1 ? ArrowUp : ArrowDown" />
            </button>
          </th>
          <th v-if="clickable"></th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(r, i) in sorted"
          :key="i"
          :class="{ clickable }"
          @click="clickable && $emit('select', r)"
          @keydown.enter="clickable && $emit('select', r)"
          :tabindex="clickable ? 0 : undefined"
        >
          <td v-for="(_, k) in cols" :key="k" :class="'col-' + k">
            <slot :name="k" :r="r">{{ format ? format(k, r) : (r[k as keyof T] ?? '—') }}</slot>
          </td>
          <td v-if="clickable"><ChevronRight class="chev" /></td>
        </tr>
      </tbody>
    </table>
    <div v-if="!rows.length" class="empty">
      {{ empty || 'Ничего не найдено. Измените условия поиска.' }}
    </div>
  </div>
</template>

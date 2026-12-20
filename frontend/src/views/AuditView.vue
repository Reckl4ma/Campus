<script setup lang="ts">
import DataTable from '@/components/common/DataTable.vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { useAudit } from '@/viewmodels/useAudit'
const { rows, cols, format, filters, busy, loaded, open, titles, ops } = useAudit()
</script>

<template>
  <div class="heading"><h1>Журнал изменений</h1></div>
  <div>
    <section class="surface">
      <div class="toolbar filters" @change="filters.page = 0">
        <select v-model="filters.table" aria-label="Таблица">
          <option :value="null">Все таблицы</option>
          <option v-for="(v, k) in titles" :value="k" :key="k">{{ v }}</option>
        </select>
        <select v-model="filters.op" aria-label="Операция">
          <option :value="null">Все операции</option>
          <option v-for="(v, k) in ops" :key="k" :value="k">{{ v }}</option>
        </select>
        <label>С<input type="date" v-model="filters.from" /></label
        ><label>По<input type="date" v-model="filters.to" /></label>
        <button class="link" @click="filters = { page: 0, table: null, op: null }">Сбросить</button>
      </div>
      <DataTable
        :cols="cols"
        :rows="rows"
        :format="format"
        clickable
        @select="open"
        :empty="busy ? 'Загрузка…' : 'Нет записей'"
      >
        <template #operation="{ r }"
          ><span
            class="status"
            :class="{ warn: r.operation === 'DELETE', calm: r.operation === 'INSERT' }"
            >{{ ops[r.operation] }}</span
          ></template
        >
      </DataTable>
      <div class="toolbar">
        <button class="btn" :disabled="!filters.page" @click="filters.page--">
          <ChevronLeft />Назад</button
        >Страница {{ filters.page + 1
        }}<button class="btn" :disabled="loaded.length < 51" @click="filters.page++">
          Далее<ChevronRight />
        </button>
      </div>
    </section>
  </div>
</template>

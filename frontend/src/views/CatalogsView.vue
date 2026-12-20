<script setup lang="ts">
import DataTable from '@/components/common/DataTable.vue'
import { Plus, Search } from 'lucide-vue-next'
import { useCatalogs } from '@/viewmodels/useCatalogs'
const props = defineProps<{ args: string }>()
const { term, tab, cols, rows, edit, format, catalogs, db } = useCatalogs(props.args)
</script>

<template>
  <div class="heading">
    <h1>Справочники</h1>
    <button v-if="tab !== 'room'" class="primary" @click="edit(tab)"><Plus />Добавить запись</button>
  </div>
  <div class="reference">
    <div class="sideNav">
      <button v-for="(meta, k) in catalogs" :key="k" :class="{ highlight: tab === k }" @click="tab = k">
        {{ meta[0] }}<small>{{ db[k].length }}</small>
      </button>
    </div>
    <section class="surface">
      <div class="toolbar">
        <h2>{{ catalogs[tab][0] }}</h2>
        <div class="grow"></div>
        <div class="search">
          <Search /><input type="search" v-model="term" placeholder="Поиск по таблице" />
        </div>
      </div>

      <DataTable
        :key="tab"
        :cols="cols"
        :rows="rows"
        :format="format"
        :clickable="tab !== 'room'"
        @select="(r) => edit(tab, r)"
        empty="Нет записей"
      />
    </section>
  </div>
</template>

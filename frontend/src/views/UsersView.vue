<script setup lang="ts">
import DataTable from '@/components/common/DataTable.vue'
import { Plus, Search } from 'lucide-vue-next'
import { useUsers } from '@/viewmodels/useUsers'
const { term, rows, busy, edit, format } = useUsers()
</script>

<template>
  <div class="heading">
    <h1>Пользователи</h1>
    <button class="primary" @click="edit('user')"><Plus />Добавить пользователя</button>
  </div>
  <div>
    <section class="surface">
      <div class="toolbar">
        <h2>Учётные записи</h2>
        <div class="grow"></div>
        <div class="search">
          <Search /><input type="search" v-model="term" placeholder="Поиск по таблице" />
        </div>
      </div>

      <DataTable
        :cols="{ login: 'Логин', role: 'Роль' }"
        :rows="rows"
        :format="format"
        clickable
        @select="(r) => edit('user', r)"
        :empty="busy ? 'Загрузка…' : 'Нет записей'"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { Search, SlidersHorizontal, Plus, Download, Monitor, Printer } from 'lucide-vue-next'
import Choice from '@/components/common/Choice.vue'
import Apps from '@/components/common/Apps.vue'
import DataTable from '@/components/common/DataTable.vue'
import { useComputers } from '@/viewmodels/useComputers'
const props = defineProps<{ args: string }>()
const {
  defaults,
  f,
  advanced,
  rows,
  busy,
  error,
  cols,
  extra,
  format,
  download,
  print,
  admin,
  edit,
  card,
  pc,
  count
} = useComputers(props.args)
</script>

<template>
  <div class="heading">
    <div>
      <h1>Компьютеры</h1>
      <p>Корпус 3 · Этаж 3</p>
    </div>
    <div class="actions">
      <button class="btn" :disabled="!rows.length || busy" @click="download"><Download />CSV</button
      ><button class="btn" title="Печать" @click="print"><Printer /></button>
      <button v-if="admin" class="primary" @click="edit('computer', { id_room: f.room })">
        <Plus />Добавить ПК
      </button>
    </div>
  </div>
  <section class="surface">
    <div class="toolbar">
      <div class="search grow">
        <Search /><input
          v-model="f.text"
          type="search"
          aria-label="Поиск компьютеров"
          placeholder="Номер ПК, модель, программа…"
        />
      </div>
      <Choice table="room" v-model="f.room" first="Все аудитории" aria-label="Аудитория" />
      <Choice table="employee" v-model="f.employee" first="Все сотрудники" aria-label="Ответственный" />
      <button class="btn" :class="{ highlight: advanced || extra }" @click="advanced = !advanced">
        <SlidersHorizontal />Фильтры {{ extra || '' }}
      </button>
    </div>
    <div v-if="advanced" class="advanced">
      <div class="formGrid">
        <label>Процессор<Choice table="processor" v-model="f.cpu" first="Любой" /></label>
        <label
          >Операционная система<Choice table="operating_system" v-model="f.os" first="Любая"
        /></label>
        <label
          >Объём ОЗУ, ГБ
          <div class="row">
            <input type="number" placeholder="От" v-model="f.min" min="0" /><input
              type="number"
              placeholder="До"
              v-model="f.max"
              min="0"
            /></div
        ></label>
        <label
          >Тип памяти<select v-model="f.memory">
            <option :value="null">Любой</option>
            <option>DDR3</option>
            <option>DDR4</option>
            <option>DDR5</option>
          </select></label
        >
        <label
          >Тип накопителя<select v-model="f.type">
            <option :value="null">Любой</option>
            <option>HDD</option>
            <option>SSD</option>
          </select></label
        >
        <label
          >Суммарная ёмкость, ГБ<input v-model="f.capacity" type="number" placeholder="Не менее" min="0"
        /></label>
        <label>Приобретены с<input type="date" v-model="f.from" /></label>
        <label>По дату<input type="date" v-model="f.to" /></label>
      </div>
      <div>
        <label
          >Приложения {{ f.apps.length && f.mode !== 'empty' ? '· ' + f.apps.length : ''
          }}<select v-model="f.mode">
            <option value="any">Есть хотя бы одно из выбранных</option>
            <option value="all">Есть все выбранные</option>
            <option value="none">Нет ни одного из выбранных</option>
            <option value="empty">Без установленных приложений</option>
          </select></label
        >
        <Apps v-if="f.mode !== 'empty'" v-model="f.apps" />
      </div>
    </div>
    <div class="tableInfo">
      <span>{{ busy ? 'Загрузка…' : count(rows.length) }}</span><button
        class="link"
        v-if="f.text || f.room || f.employee || extra"
        @click="f = defaults()"
      >
        Сбросить фильтры
      </button>
    </div>
    <div v-if="error" class="error">{{ error }}</div>
    <DataTable
      v-else
      :rows="rows"
      :cols="cols"
      :format="format"
      clickable
      @select="(r) => card(r.id_computer)"
      :empty="busy ? 'Загрузка…' : ''"
    >
      <template #id_computer="{ r }"
        ><span class="pcTag"><Monitor />{{ pc(r.id_computer) }}</span></template
      >
    </DataTable>
  </section>
</template>

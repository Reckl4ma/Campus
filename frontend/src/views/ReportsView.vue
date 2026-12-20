<script setup lang="ts">
import { Printer, Download } from 'lucide-vue-next'
import Choice from '@/components/common/Choice.vue'
import DataTable from '@/components/common/DataTable.vue'
import { useReports } from '@/viewmodels/useReports'

const {
  groups,
  report,
  f,
  group,
  rows,
  busy,
  error,
  period,
  format,
  summary,
  download,
  print,
  today,
  employees,
  max,
  open,
  db,
  label,
  money
} = useReports()
</script>

<template>
  <div class="heading">
    <h1>Отчёты</h1>
    <div class="actions">
      <button class="btn" :disabled="!rows.length" @click="download"><Download />CSV</button
      ><button class="primary" :disabled="!rows.length" @click="print"><Printer />Печать / PDF</button>
    </div>
  </div>
  <div class="tabs">
    <button v-for="(title, n) in groups" :key="n" :class="{ active: group === +n }" @click="f.n = +n">
      {{ title }}
    </button>
  </div>
  <section class="surface report">
    <div class="reportHead">
      <div class="row">
        <h2>{{ report[0] }}</h2>
        <div class="grow"></div>
        <small>На {{ today }}</small>
      </div>
      <div class="filters" v-if="f.n !== 0">
        <Choice
          v-if="f.n === 5"
          v-model="f.employee"
          table="employee"
          first="Все сотрудники"
          aria-label="Сотрудник"
        />
        <div v-if="group === 8" class="switch">
          <button :class="{ chosen: f.n === 8 }" @click="f.n = 8">Рекомендации</button
          ><button :class="{ chosen: f.n === 2 }" @click="f.n = 2">Старше 5 лет</button>
        </div>
        <template v-if="f.n === 8"
          ><label>Минимум ОЗУ, ГБ<input type="number" v-model="f.min" min="1" /></label>
          <details class="cpuFilter">
            <summary>Устаревшие процессоры ({{ f.cpus.length }})</summary>
            <div class="checks">
              <label v-for="r in db.processor" :key="r.id_processor"
                ><input type="checkbox" v-model="f.cpus" :value="r.id_processor" />{{
                  label('processor', r.id_processor)
                }}</label
              >
            </div>
          </details></template
        >
        <label v-if="f.n === 9"
          >Минимум ПК с ОЗУ до 8 ГБ включительно<input type="number" v-model="f.low" min="0"
        /></label>
        <div v-if="group === 10" class="switch">
          <button :class="{ chosen: f.n === 10 }" @click="f.n = 10">По годам</button
          ><button :class="{ chosen: f.n === 3 }" @click="f.n = 3">За период</button>
        </div>
        <template v-if="f.n === 10"
          ><label>С<input type="number" v-model="f.start" min="1900" max="2100" /></label
          ><label>По<input type="number" v-model="f.end" min="1900" max="2100" /></label
        ></template>
        <template v-if="f.n === 3"
          ><label>С<input type="date" v-model="f.from" /></label
          ><label>По<input type="date" v-model="f.to" /></label
          ><button class="link" @click="period(5)">5 лет</button
          ><button class="link" @click="period(1)">Текущий год</button></template
        >
      </div>
      <p v-if="f.n === 8">
        К замене относятся ПК старше пяти лет с нехваткой памяти или устаревшим процессором. Для более
        новых ПК с такими характеристиками предлагается модернизация. Остальные старые ПК остаются под
        наблюдением.
      </p>
      <p v-if="f.n === 8 && f.cpus.length">
        Выбранные процессоры — {{ f.cpus.map((x) => label('processor', x)).join(', ') }}
      </p>
      <p v-if="group === 10">Учтены компьютеры, которые сейчас числятся в базе.</p>
      <div v-if="error" class="error">{{ error }}</div>
      <div v-else-if="!busy" class="reportTotal">
        <strong>{{ summary[0] }}</strong><span>{{ summary[1] }}</span>
      </div>
    </div>
    <div v-if="f.n === 10 && rows.length" class="chart">
      <div v-for="r in rows" :key="r.yr">
        <b>{{ r.total }}</b><i :style="{ height: (108 * (r.total ?? 0)) / max + 2 + 'px' }"></i
        >{{ r.yr }}
      </div>
    </div>
    <template v-if="f.n === 5 && rows.length">
      <div class="subtotal" v-for="e in employees" :key="e.id_employee">
        <span>{{ label('employee', e.id_employee ?? null) }}</span><span
          >{{ e.units }} ПК · {{ money(e.amount ?? 0) }}</span
        >
      </div>
    </template>
    <DataTable
      v-if="!error"
      :key="f.n"
      :cols="report[1]"
      :rows="rows"
      :format="format"
      :clickable="![9, 10].includes(f.n)"
      @select="open"
      :empty="busy ? 'Загрузка…' : 'Нет данных по выбранным условиям.'"
    >
      <template #action="{ r }"
        ><span
          class="status"
          :class="{ warn: r.action === 'Замена', calm: r.action === 'Наблюдение' }"
          >{{ r.action }}</span
        ></template
      >
    </DataTable>
  </section>
</template>

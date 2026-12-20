<script setup lang="ts">
import {
  Building2,
  ChevronRight,
  Map,
  List,
  ChevronDown,
  LayoutGrid,
  ArrowUpRight,
  UserRound,
  Plus,
  Monitor,
  ChevronLeft
} from 'lucide-vue-next'
import Floor from '@/components/floor/Floor.vue'
import { useFloorPlan } from '@/viewmodels/useFloorPlan'

const {
  list,
  tiles,
  pcs,
  busy,
  rooms,
  selected,
  total,
  people,
  choose,
  currentRoom,
  card,
  money,
  count,
  shortName,
  pc,
  admin,
  edit,
  planNumber
} = useFloorPlan()
</script>

<template>
  <div class="heading">
    <div>
      <h1>План этажа</h1>
      <p class="crumb"><Building2 />Корпус 3 <ChevronRight /> Этаж 3 <b>·</b> {{ count(total) }}</p>
    </div>
    <div class="switch">
      <button :class="{ chosen: !list }" @click="list = false"><Map />Схема</button
      ><button :class="{ chosen: list }" @click="list = true"><List />Список</button>
    </div>
  </div>
  <div class="workspace">
    <section class="canvas surface">
      <Floor v-if="!list" :rooms="rooms" :chosen="currentRoom" @select="choose" />
      <div v-else class="roomList">
        <h2>Аудитории</h2>
        <button
          v-for="r in rooms"
          :key="r.id_room"
          :class="{ highlight: r.id_room === currentRoom }"
          @click="choose(r.id_room)"
        >
          <div>
            <strong>Аудитория {{ r.room_number }}</strong
            ><small>{{ count(r.computer_count) }}{{ planNumber(r) ? '' : ' · Вне схемы' }}</small>
          </div>
          <span>{{ money(r.total_cost) }}</span><ChevronRight />
        </button>
      </div>
    </section>
    <aside ref="panel" class="roomPanel surface" v-if="selected">
      <div class="panelTop">
        <div class="row">
          <label class="roomSelect"
            >Аудитория {{ selected.room_number }}<ChevronDown />
            <select v-model="currentRoom" aria-label="Выбрать аудиторию">
              <option v-for="r in rooms" :value="r.id_room" :key="r.id_room">
                Аудитория {{ r.room_number }}
              </option>
            </select></label
          >
          <div class="grow"></div>
          <button
            class="icon"
            title="Предыдущая аудитория"
            @click="choose(rooms[(rooms.indexOf(selected) + rooms.length - 1) % rooms.length].id_room)"
          >
            <ChevronLeft /></button
          ><button
            class="icon"
            title="Следующая аудитория"
            @click="choose(rooms[(rooms.indexOf(selected) + 1) % rooms.length].id_room)"
          >
            <ChevronRight />
          </button>
        </div>
        <div class="responsible" v-if="people.length" :title="'Ответственные: ' + people.join(', ')">
          <UserRound />{{ people.map(shortName).join(', ') }}
        </div>
        <div class="roomStats">
          <div>
            <small>Компьютеры</small><strong>{{ selected.computer_count }}</strong>
          </div>
          <div>
            <small>Общая стоимость</small><strong>{{ money(selected.total_cost) }}</strong>
          </div>
        </div>
      </div>
      <div class="panelTitle row">
        <h3>Рабочие места</h3>
        <div class="grow"></div>
        <button class="icon" :class="{ highlight: tiles }" @click="tiles = true" title="Плитка">
          <LayoutGrid />
        </button>
        <button class="icon" :class="{ highlight: !tiles }" @click="tiles = false" title="Строки">
          <List />
        </button>
      </div>
      <div class="positions" :class="{ tiles }" :key="currentRoom + ':' + tiles" :aria-busy="busy">
        <button
          v-for="(p, i) in pcs"
          :key="p.id_computer"
          @click="card(p.id_computer)"
          :title="
            [p.processor, p.ram_capacity + ' ГБ', p.operating_system, p.app_count + ' прил.'].join(' · ')
          "
          :style="{ '--i': Math.min(i, 8) }"
        >
          <svg v-if="tiles" class="terminal" viewBox="0 0 60 48" aria-hidden="true">
            <path d="M24 33h12l1.5 8H22.5z" fill="#9eaec6" />
            <path d="M17 40h26v3H17z" fill="#bac8d9" />
            <rect x="3" y="3" width="54" height="34" rx="3.3" fill="#395377" />
            <rect x="5.6" y="5.6" width="48.8" height="27" rx=".8" fill="#afcdfc" />
            <path d="M6 32 54 11v21" fill="#7faaf2" />
            <path d="M23 32 54 19v13" fill="#4a80db" />
            <circle cx="30" cy="34.7" r=".92" fill="white" />
          </svg>
          <Monitor v-else />
          <span
            >{{ pc(p.id_computer)
            }}<small v-if="!tiles"
              >{{ p.processor }} · {{ p.ram_capacity }} ГБ · {{ p.app_count }} прил.</small
            ></span
          >
          <ChevronRight v-if="!tiles" />
        </button>
        <p v-if="!pcs.length && !busy">В аудитории пока нет компьютеров.</p>
        <button v-if="admin" class="addSeat" @click="edit('computer', { id_room: currentRoom })">
          <Plus />Добавить
        </button>
      </div>
      <a :href="'#computers?room=' + currentRoom" class="roomLink">Открыть в реестре <ArrowUpRight /></a>
    </aside>
    <aside v-else class="surface empty">
      Нет аудиторий. <a v-if="admin" href="#catalogs">Открыть справочники</a>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { Plus, Minus, Maximize, Monitor } from 'lucide-vue-next'
import { planNumber } from '@/viewmodels/state'
import type { Room } from '@/models/Catalog'
const props = withDefaults(
  defineProps<{ rooms?: Room[]; chosen?: number | null; blueprint?: boolean }>(),
  { rooms: () => [] }
)
const emit = defineEmits(['select'])
// Два крыла в общей системе координат. Ось второго крыла повёрнута на 55°.
const straight = (x: number, y: number) => [x, y + 630]
const wing = (x: number, y: number) => [
  530 + 0.573576 * x + 0.819152 * y,
  630 - 0.819152 * x + 0.573576 * y
]
const edge = (y: number) => 530 + 0.520567 * y
const points = (ps: number[][]) => ps.map((p) => p.join(',')).join(' ')
const endWall = [wing(665, 87), wing(635, 87), wing(635, 145)]
const unassignedRoom = points([wing(520, 40), wing(665, 40), ...endWall, wing(520, 145)])
const outline = points([
  [0, 485],
  [edge(-145), 485],
  wing(665, -145),
  ...endWall,
  [edge(145), 775],
  [0, 775]
])
const shapes: {
  i: number
  polygon: string
  center: number[]
  windows: string
  door: string
  swing: string
}[] = []
function section(i: number, start: number, end: number, side: number, axis = straight, joint = false) {
  const a = side * 40,
    b = side * 145
  const p = (y: number) => (joint ? [edge(y), 630 + y] : axis(start, y))
  const atBend = axis === straight && end === edge(145)
  const ps = [p(a), atBend ? [edge(a), 630 + a] : axis(end, a), axis(end, b), p(b)]
  // У аудитории 3309 стена вдоль коридора доходит до перегородки с 3307.
  if (i === 9) ps.push(straight(edge(b), a))
  const center = ps.reduce(([x, y], [u, v]) => [x + u / ps.length, y + v / ps.length], [0, 0])
  const width = end - (joint ? -side * 75.48 : start)
  const windowFrom = end - width * 0.75,
    windowTo = end - width * 0.25
  const doorEnd = atBend ? edge(a) : end
  const x = doorEnd - Math.min((doorEnd - (joint ? -side * 20.82 : start)) * 0.24, 32)
  const arc = Array.from({ length: 10 }, (_, i) =>
    axis(x - 23 + 23 * Math.cos((i * Math.PI) / 18), a + side * 23 * Math.sin((i * Math.PI) / 18))
  )
  shapes.push({
    i,
    polygon: points(ps),
    center,
    windows: points([axis(windowFrom, b), axis(windowTo, b)]),
    door: points([axis(x - 23, a), axis(x, a)]),
    swing: points([...arc, axis(x - 23, a)])
  })
}
// Первый аргумент — последние две цифры номера аудитории.
section(1, 0, 158, -1)
section(3, 158, 254, -1)
section(5, 254, 296, -1)
section(7, 352, edge(-145), -1)
section(2, 0, 103, 1)
section(4, 103, 185, 1)
section(15, 185, 374, 1)
section(6, 374, 445, 1)
section(8, 445, edge(145), 1)
section(9, 0, 110, -1, wing, true)
section(16, 110, 368, -1, wing)
section(11, 368, 440, -1, wing)
section(13, 440, 510, -1, wing)
section(18, 510, 590, -1, wing)
section(20, 590, 665, -1, wing)
section(17, 365, 520, 1, wing)
section(10, 0, 144, 1, wing, true)
section(12, 144, 224, 1, wing)
section(14, 224, 306, 1, wing)
section(19, 306, 365, 1, wing)
const slots = computed(() => {
  const rooms: Record<number, Room> = {}
  for (const room of props.rooms) {
    const number = planNumber(room)
    if (number !== null) rooms[number] = room
  }
  return rooms
})
const enabled = (i: number) => !props.blueprint && slots.value[i]
const active = (i: number) => !!slots.value[i] && slots.value[i].id_room === props.chosen
const hint = (i: number) => (slots.value[i] ? 'Аудитория ' + slots.value[i].room_number : 'Зона ' + i)
const select = (i: number) => {
  if (!moved && enabled(i)) emit('select', slots.value[i].id_room)
}
const zoom = ref(1),
  pos = reactive({ x: 0, y: 0 }),
  drag = ref<{ x: number; y: number } | null>(null)
let moved = false
function scale(delta: number) {
  zoom.value = delta ? Math.min(3, Math.max(1, zoom.value + delta)) : 1
  if (zoom.value === 1) pos.x = pos.y = 0
}
function start(e: PointerEvent) {
  moved = false
  if (zoom.value === 1 || e.button !== 0) return
  drag.value = { x: e.clientX - pos.x, y: e.clientY - pos.y }
}
function move(e: PointerEvent) {
  if (!drag.value) return
  const x = e.clientX - drag.value.x,
    y = e.clientY - drag.value.y
  if (!moved && Math.hypot(x - pos.x, y - pos.y) < 4) return
  moved = true
  const { width, height } = (e.currentTarget as Element).getBoundingClientRect(),
    k = (zoom.value - 1) / 2
  pos.x = Math.max(-width * k, Math.min(width * k, x))
  pos.y = Math.max(-height * k, Math.min(height * k, y))
}
function selectByKey(n: number) {
  moved = false
  select(n)
}
</script>

<template>
  <div class="floor" :class="{ blueprint, zoomed: zoom > 1 }">
    <div
      class="drawing"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="drag = null"
      @pointercancel="drag = null"
      @pointerleave="drag = null"
    >
      <svg
        viewBox="-43 -44 1120 870"
        role="group"
        aria-label="Схема третьего этажа"
        :style="{
          transform: 'translate(' + pos.x + 'px,' + pos.y + 'px) scale(' + zoom + ')',
          transition: drag ? 'none' : ''
        }"
      >
        <defs>
          <pattern
            id="diagonal"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(42)"
          >
            <path d="M0 0V8" stroke="currentColor" opacity=".23" stroke-width="2" />
          </pattern>
        </defs>
        <g class="building">
          <polygon class="shadow" :points="outline" transform="translate(0 10)" />
          <polygon :points="outline" class="hall" />
          <path d="M20 630H530L889 117" class="axis" />
          <path d="M296 485H352V590H296Z" class="wall" />
          <g class="stair">
            <path v-for="i in 10" :key="i" :d="'M296 ' + (485 + i * 9) + 'h56'" />
            <path d="M324 485V577M310 540V501H338V540m-7-8 7 8 7-8" />
          </g>
          <polygon class="wall" :points="unassignedRoom" />
          <polygon fill="url(#diagonal)" :points="unassignedRoom" />
          <path d="M296 590H352" class="fine" />
          <g
            v-for="s in shapes"
            :key="s.i"
            class="zone"
            :class="{
              interactive: enabled(s.i),
              linked: slots[s.i]?.computer_count,
              selected: active(s.i)
            }"
            :tabindex="enabled(s.i) ? 0 : undefined"
            :role="enabled(s.i) ? 'button' : undefined"
            :aria-label="enabled(s.i) ? hint(s.i) : undefined"
            :aria-pressed="enabled(s.i) ? active(s.i) : undefined"
            @click="select(s.i)"
            @keydown.enter.prevent="selectByKey(s.i)"
            @keydown.space.prevent="selectByKey(s.i)"
          >
            <polygon :points="s.polygon" class="wall" />
            <polyline :points="s.door" class="gap" />
            <polyline :points="s.swing" class="door" />
            <g
              :transform="'translate(' + s.center.join(' ') + ')' + (s.i === 5 ? ' rotate(-90)' : '')"
              text-anchor="middle"
              v-if="slots[s.i]"
            >
              <text v-if="!slots[s.i].computer_count" y="6" font-size="19" font-weight="550">
                {{ slots[s.i].room_number }}
              </text>
              <g v-else :transform="[5, 6, 9, 11, 13, 19].includes(s.i) ? 'scale(.7)' : ''">
                <text y="-1" font-size="26" font-weight="680">{{ slots[s.i].room_number }}</text>
                <g transform="translate(-20 9)">
                  <Monitor :size="21" :stroke-width="2.2" />
                  <text x="35" y="18" font-size="21" font-weight="580">
                    {{ slots[s.i].computer_count }}
                  </text>
                </g>
              </g>
            </g>
          </g>
          <polygon :points="outline" class="exterior" />
          <g v-for="s in shapes" :key="'w' + s.i" class="window">
            <polyline :points="s.windows" />
            <polyline :points="s.windows" class="inner" />
          </g>
          <path class="gap exit" d="M0 609v42M905 81l32 22" />
          <path d="M-19 630H17M4 617L17 630L4 643" class="fine" />
        </g>
      </svg>
    </div>
    <div v-if="!blueprint" class="legend">
      <span><i class="swatch blue"></i>Выбрано</span><span><i class="swatch pale"></i>С техникой</span
      ><span><i class="swatch"></i>Без техники</span>
    </div>
    <div v-if="!blueprint" class="zoom">
      <button @click="scale(0.5)" title="Увеличить" :disabled="zoom >= 3"><Plus /></button>
      <button @click="scale(-0.5)" title="Уменьшить" :disabled="zoom <= 1"><Minus /></button>
      <button @click="scale(0)" title="Вписать в окно"><Maximize /></button>
    </div>
  </div>
</template>
<style scoped>
.floor {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  width: 100%;
  height: 100%;
  background-color: #fbfcfe;
  background-image: radial-gradient(#d7dfeb 0.9px, transparent 1px);
  background-size: 16px 16px;
  --wall: #94a6bb;
  --outer: #607895;
  --room: #eaf0f6;
  --ground: #fff;
  --line: #c8d3e2;
  color: #70839a;
}
.drawing {
  position: absolute;
  inset: 8px 26px 37px 9px;
  user-select: none;
}
.drawing > svg {
  width: 100%;
  height: 100%;
  transition: transform 0.28s ease;
}
.zoomed .drawing {
  cursor: grab;
  touch-action: none;
}
.zoomed .drawing:active {
  cursor: grabbing;
}
.building {
  stroke-linejoin: round;
}
.shadow {
  fill: #c0ccdb;
  filter: drop-shadow(0 10px 12px #38578623);
}
.hall,
.gap {
  fill: var(--ground);
  stroke: var(--ground);
  stroke-width: 6;
}
.wall {
  stroke: var(--wall);
  stroke-width: 3;
  fill: var(--room);
  transition:
    fill 0.2s,
    stroke 0.2s;
}
.axis {
  fill: none;
  stroke: var(--line);
  stroke-width: 2.6;
  stroke-dasharray: 12 9;
}
.exterior,
.fine,
.door,
.stair,
.window {
  fill: none;
  pointer-events: none;
  stroke: var(--outer);
  stroke-width: 7;
}
.stair,
.door,
.fine {
  stroke: var(--wall);
  stroke-width: 1.75;
}
.fine {
  stroke-width: 3;
}
.window {
  stroke-width: 7;
}
.inner {
  stroke: #f8fbff;
  stroke-width: 3;
}
.exit {
  stroke-width: 10;
}
.zone {
  outline: 0;
  fill: currentColor;
}
.interactive {
  cursor: pointer;
  touch-action: manipulation;
  color: #51657f;
}
.linked {
  color: #184eb9;
}
.linked .wall {
  fill: #cfdefe;
  stroke: #5f8ee8;
}
.interactive:hover .wall,
.interactive:focus-visible .wall {
  fill: #b3cdfc;
  stroke: #2256ce;
  stroke-width: 5;
}
.selected,
.selected:hover {
  color: white;
}
.selected .wall,
.selected:hover .wall,
.selected:focus-visible .wall {
  fill: #2258d6;
  stroke: #1645b5;
}
.selected .door {
  stroke: #91affb;
}
.linked .door {
  opacity: 0.52;
}
.interactive:focus-visible .wall {
  stroke: #092963;
  stroke-width: 7;
}
.legend,
.zoom {
  display: flex;
  position: absolute;
  align-items: center;
}
.legend {
  bottom: 19px;
  left: 23px;
  gap: 20px;
  font-size: 12px;
  color: #516278;
  pointer-events: none;
}
.legend span {
  display: flex;
  align-items: center;
  gap: 7px;
}
.swatch {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: #eaf0f6;
  border: 1px solid #bac7d6;
}
.swatch.blue {
  background: #2258d6;
  border-color: #2258d6;
}
.swatch.pale {
  background: #cfdefe;
  border-color: #92b1f3;
}
.zoom {
  right: 18px;
  bottom: 18px;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 6px #19314b0c;
}
.zoom button {
  height: 36px;
  width: 36px;
  background: white;
  justify-content: center;
  border-radius: 0;
  color: #415269;
}
.zoom button + button {
  border-top: 1px solid var(--border);
}
.zoom button:hover {
  background: #f1f5fb;
  color: var(--blue);
}
.blueprint {
  background: none;
  --outer: #1648ab;
  --wall: #4576d3;
  --room: #cbdfff80;
  --ground: #edf4ff;
  --line: #75a0e3;
}
.blueprint .drawing {
  inset: 0;
}
.blueprint .shadow {
  fill: #9dbcf2;
  filter: none;
}
.blueprint .inner {
  stroke: white;
}
@media (max-width: 700px) {
  .legend {
    font-size: 10px;
    gap: 11px;
    left: 12px;
    bottom: 10px;
  }
  .zoom {
    bottom: 36px;
    right: 9px;
  }
  .zoom button {
    width: 31px;
    height: 32px;
  }
  .drawing {
    inset: 8px 19px 30px 6px;
  }
}
</style>

<script setup lang="ts">
import { X, Trash2, Pencil, Plus, TriangleAlert } from 'lucide-vue-next'
import Choice from '@/components/common/Choice.vue'
import Apps from '@/components/common/Apps.vue'
import { useDialog } from '@/viewmodels/useDialog'
const {
  m,
  kind,
  userForm,
  isPC,
  self,
  fields,
  missing,
  row,
  v,
  apps,
  disks,
  cardInfo,
  names,
  title,
  auditKeys,
  auditNames,
  error,
  busy,
  confirm,
  dialog,
  close,
  submit,
  askDelete,
  admin,
  edit,
  pc,
  label,
  choices,
  numeric,
  titles,
  audit
} = useDialog()
</script>

<template>
  <dialog
    ref="dialog"
    class="drawer"
    aria-labelledby="dialogTitle"
    @cancel.prevent="close"
    @click.self="
      (e) => {
        if (dialog && e.clientX < dialog.getBoundingClientRect().left) close()
      }
    "
  >
    <div class="drawerTop">
      <h2 id="dialogTitle">{{ title }}</h2>
      <button class="icon" @click="close" aria-label="Закрыть"><X /></button>
    </div>
    <template v-if="m.type === 'card' && row">
      <article class="drawerBody">
        <section v-for="[heading, items] in cardInfo" :key="heading" class="info">
          <h3>{{ heading }}</h3>
          <dl>
            <template v-for="(value, k) in items" :key="k"
              ><dt>{{ k }}</dt>
              <dd>{{ value }}</dd></template
            >
          </dl>
        </section>
        <div class="software">
          <h3>Приложения · {{ row.software.length }}</h3>
          <div v-for="a in row.software" :key="a.id_application">
            {{ a.name }}<span>{{ a.version }}</span>
          </div>
          <p v-if="!row.software.length">Нет зарегистрированных приложений</p>
        </div>
      </article>
      <div class="drawerFoot" v-if="admin">
        <button class="primary" @click="edit('computer', row)"><Pencil />Изменить компьютер</button>
      </div>
    </template>
    <template v-if="m.type === 'audit'">
      <div class="drawerBody">
        <section class="info">
          <h3>{{ titles[audit.table_name] || audit.table_name }}</h3>
          <dl>
            <dt>Время</dt>
            <dd>{{ new Date(audit.event_time).toLocaleString('ru-RU') }}</dd>
            <dt>Пользователь</dt>
            <dd>{{ audit.app_login || 'Не указан' }}</dd>
            <dt>Роль БД</dt>
            <dd>{{ audit.database_user }}</dd>
            <dt>Операция</dt>
            <dd>{{ audit.operation }}</dd>
          </dl>
        </section>
        <table class="diff">
          <thead>
            <tr>
              <th>Поле</th>
              <th>Было</th>
              <th>Стало</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="key in auditKeys"
              :key="key"
              :class="{ changed: audit.old_data?.[key] !== audit.new_data?.[key] }"
            >
              <td>{{ auditNames[key] || key }}</td>
              <td>{{ audit.old_data?.[key] ?? '—' }}</td>
              <td>{{ audit.new_data?.[key] ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div></template
    >
    <form v-if="m.type === 'edit'" class="editForm" @submit.prevent="submit(false)">
      <div class="drawerBody">
        <template v-if="confirm">
          <div class="warning">
            <TriangleAlert />
            <h3>Удалить {{ names[kind] }}?</h3>
          </div>
          <p>
            {{
              isPC
                ? pc(m.id!) + ' и его связи с программами будут удалены. Сборка останется в справочнике.'
                : (userForm ? v.login : label(kind, m.id!)) + ' · Отменить удаление будет нельзя.'
            }}
          </p>
        </template>
        <section v-else-if="missing.length" class="prerequisites">
          <h3>Сначала заполните справочники</h3>
          <p>
            Добавьте хотя бы одну запись в каждый из этих разделов по порядку. Затем вернитесь к форме.
          </p>
          <ol>
            <li v-for="table in missing" :key="table">
              <a class="link" :href="'#catalogs?tab=' + table">{{ titles[table] }}</a>
            </li>
          </ol>
        </section>
        <template v-else-if="userForm">
          <label
            >Логин<input
              v-model.trim="v.login"
              :disabled="!!m.id"
              required
              maxlength="100"
              autocomplete="off"
          /></label>
          <label
            >Роль<select v-model="v.role" :disabled="self">
              <option v-for="opt in choices.role" :value="opt" :key="opt">{{ opt }}</option>
            </select></label
          >
          <label
            >{{ m.id ? 'Новый пароль' : 'Пароль'
            }}<input
              type="password"
              v-model="v.password"
              :required="!m.id"
              minlength="8"
              autocomplete="new-password"
              placeholder="От 8 символов"
          /></label>
          <p v-if="m.id">Оставьте поле пустым, чтобы сохранить текущий пароль.</p>
        </template>
        <template v-else>
          <p v-if="m.id && isPC">
            Изменения для {{ pc(m.id!) }}. Чтобы переместить компьютер, выберите другую аудиторию.
          </p>
          <p v-if="m.id && kind === 'assembly'">
            Цена и дата покупки изменятся у всех ПК этой партии. Для замены комплектующих создайте новую
            сборку.
          </p>
          <template v-for="(name, k) in fields" :key="k">
            <label
              >{{ name }}
              <Choice v-if="k.startsWith('id_')" v-model="v[k]" :table="k.slice(3)" required />
              <select v-else-if="choices[k]" v-model="v[k]" required>
                <option v-for="opt in choices[k]" :key="opt">{{ opt }}</option>
              </select>
              <input
                v-else-if="numeric.includes(k)"
                type="number"
                v-model="v[k]"
                :min="['price', 'video_memory'].includes(k) ? 0 : k === 'base_frequency' ? 0.01 : 1"
                :step="['base_frequency', 'price'].includes(k) ? 0.01 : 1"
                required
              />
              <input
                v-else
                :type="k === 'purchase_date' ? 'date' : 'text'"
                v-model="v[k]"
                :readonly="k === 'building'"
                required
              />
            </label>
          </template>
          <template v-if="isPC"
            ><h3>Приложения · {{ apps.length }}</h3>
            <Apps v-model="apps"
          /></template>
          <template v-if="kind === 'assembly'"
            ><h3>Накопители</h3>
            <small>Выберите хотя бы один SSD или HDD.</small>
            <div class="row disk" v-for="(disk, i) in disks" :key="i">
              <Choice table="storage_drive" v-model="disk.id_storage_drive" required aria-label="Диск" />
              <input
                v-model="disk.quantity"
                type="number"
                min="1"
                required
                aria-label="Количество дисков"
              /><button
                v-if="disks.length > 1"
                type="button"
                class="icon"
                @click="disks.splice(i, 1)"
                title="Убрать диск"
              >
                <X />
              </button>
            </div>
            <button
              type="button"
              class="btn"
              @click="disks.push({ id_storage_drive: null, quantity: 1 })"
            >
              <Plus />Добавить накопитель
            </button>
          </template>
        </template>
      </div>
      <div v-if="error" class="error" role="alert">{{ error }}</div>
      <div class="drawerFoot">
        <button
          v-if="m.id && !self && !confirm"
          type="button"
          class="icon danger"
          @click="askDelete"
          title="Удалить"
        >
          <Trash2 />
        </button>
        <div class="grow"></div>
        <button type="button" class="btn" @click="confirm ? (confirm = false) : close()">Отмена</button>
        <button v-if="confirm" type="button" class="primary red" @click="submit(true)" :disabled="busy">
          Удалить
        </button>
        <button v-else-if="!missing.length" type="submit" class="primary" :disabled="busy">
          {{ busy ? 'Сохранение…' : 'Сохранить' }}
        </button>
      </div>
    </form>
    <div v-if="error && m.type !== 'edit'" class="error">{{ error }}</div>
  </dialog>
</template>

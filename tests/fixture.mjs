import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

// На каждый запуск создаётся отдельный проект Compose с пустой БД и случайными портами.
const key = () => randomBytes(16).toString('hex')
const project = 'campus-test-' + key().slice(0, 12)
const env = {
  ...process.env,
  POSTGRES_PASSWORD: key(),
  CAMPUS_API_PASSWORD: key(),
  PG_PORT: '0',
  HTTP_PORT: '0',
  HTTPS_PORT: '0',
  HTTPS_BIND: '127.0.0.1'
}

function compose(args, input) {
  return execFileSync('docker', ['compose', '-f', 'compose.yaml', '-p', project, ...args], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env,
    encoding: 'utf8',
    stdio: 'pipe',
    input,
    windowsHide: true
  }).trim()
}

export const credentials = { login: 'admin', password: key() }
export const reader = { login: 'reader', password: key() }
let base

export function start() {
  compose(['up', '--build', '-d', '--wait', '--wait-timeout', '120'])
  const address = compose(['port', 'frontend', '80'])
  assert.match(address, /^127\.0\.0\.1:\d+$/)
  base = 'http://' + address + '/api/'
}

export function stop() {
  compose(['down', '--volumes', '--rmi', 'local'])
}

function createFirstAdmin() {
  const psql = [
    'exec', '-T', 'database', 'psql', '-XAtq', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'campus'
  ]
  const count = compose(psql, 'SELECT count(*) FROM system.app_user;')
  assert.equal(count, '0', 'После инициализации в базе не должно быть учётных записей')

  // Пароль передаётся через stdin, а не в аргументах процесса.
  compose(psql, String.raw`\set password ${credentials.password}
CALL system.create_user('${credentials.login}', :'password', 'администратор');`)
}

// Клиенты используют независимые сеансы. cookie возвращается только этому экземпляру Campus.
export class Client {
  #cookie = ''

  async request(method, path, body, expected) {
    const response = await fetch(base + path, {
      method,
      redirect: 'error',
      headers: { cookie: this.#cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    })
    const cookie = response.headers.get('set-cookie')
    if (cookie) this.#cookie = cookie.split(';')[0]
    const text = await response.text()
    assert.equal(response.status, expected, method + ' ' + path + ': HTTP ' + response.status +
      (response.ok ? '' : ' ' + text.slice(0, 180)))
    return text ? JSON.parse(text) : null
  }

  get(path, status = 200) { return this.request('GET', path, undefined, status) }
  post(path, body, status = 200) { return this.request('POST', path, body, status) }
  put(path, body, status = 204) { return this.request('PUT', path, body, status) }
  delete(path, status = 204) { return this.request('DELETE', path, undefined, status) }
  login(account, status = 200) { return this.post('auth/login', account, status) }
}

export async function prepare(admin) {
  createFirstAdmin()
  await admin.login(credentials)
  await admin.post('users', { ...reader, role: 'пользователь' }, 204)

  // Данные о технике создаются через Web API. Идентификаторы берутся из ответов сервера.
  async function add(kind, fields) {
    await admin.post('catalogs/' + kind, fields, 204)
    return (await admin.get('catalogs'))[kind].at(-1)['id_' + kind]
  }

  const id_manufacturer = await add('manufacturer', { name: 'Campus' })
  const model = (name) => add('model', { id_manufacturer, model: name })
  const id_processor = await add('processor', {
    id_model: await model('CPU'), core_count: 4, thread_count: 8, base_frequency: 3.2
  })
  const id_ram = await add('ram', {
    id_model: await model('RAM'), memory_type: 'DDR4', module_count: 2, module_capacity: 4
  })
  const id_graphics_adapter = await add('graphics_adapter', {
    id_model: await model('GPU'), graphics_adapter_type: 'Встроенная', video_memory: 0
  })
  const id_storage_drive = await add('storage_drive', {
    id_model: await model('SSD'), storage_type: 'SSD', capacity: 512
  })
  const assembly = {
    id_processor, id_ram, id_graphics_adapter, price: 50000, purchase_date: '2019-10-10',
    disks: [{ id_storage_drive, quantity: 1 }]
  }
  const { id: id_assembly } = await admin.post('assemblies', assembly)
  const id_employee = await add('employee', { last_name: 'Орлов', first_name: 'Иван', patronymic: 'Иванович' })
  const id_operating_system = await add('operating_system', {
    name: 'Windows', version: '11', edition: 'Pro', build_number: '22631', architecture: 'x64'
  })
  const python = await add('application', { name: 'Python', version: '3.12.0' })
  const editor = await add('application', { name: 'Visual Studio Code', version: '1.103' })
  const { room } = await admin.get('catalogs')
  const roomId = number => room.find(r => r.room_number === number).id_room
  const computer = { id_assembly, id_employee, id_operating_system, id_room: roomId('3315'), apps: [python, editor] }
  const { id: first } = await admin.post('computers', computer)
  const otherRoom = roomId('3317')
  const { id: second } = await admin.post('computers', { ...computer, id_room: otherRoom, apps: [editor] })
  return { assembly, computer, first, second, python, editor, otherRoom }
}

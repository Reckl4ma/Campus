import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { Client, credentials, reader, prepare, start, stop } from './fixture.mjs'

const admin = new Client()
const user = new Client()
let data

before(async () => {
  start()
  data = await prepare(admin)
  await user.login(reader)
})
after(stop)

const search = (fields = {}) => user.post('computers/search', fields)
const report = (number, options = {}) => user.post('reports/' + number, options)
const audit = (op) => admin.post('audit/search', { table: 'application', op })
const applications = () => user.get('applications')
const ids = rows => rows.map(row => row.id_computer)

describe('Аутентификация и сеансы', () => {
  it('Доступ до входа', async () => {
    await new Client().get('auth/session', 401)
  })

  it('Неверный пароль', async () => {
    const client = new Client()
    const result = await client.login({ ...reader, password: reader.password + 'x' }, 401)
    assert.equal(result.error, 'Неверный логин или пароль')
    await client.get('auth/session', 401)
  })

  it('Вход и чтение сеанса', async () => {
    const firstAdmin = await admin.get('auth/session')
    assert.equal(firstAdmin.login, credentials.login)
    assert.equal(firstAdmin.role, 'администратор')
    const session = await user.get('auth/session')
    assert.equal(session.login, reader.login)
    assert.equal(session.role, 'пользователь')
  })

  it('Завершение отдельного сеанса', async () => {
    const client = new Client()
    await client.login(reader)
    await client.post('auth/logout', {}, 204)
    await client.get('auth/session', 401)
    assert.equal((await user.get('auth/session')).login, reader.login)
  })
})

describe('Разграничение прав доступа', () => {
  it('Чтение журнала администратором', async () => {
    assert.ok((await audit()).length > 0)
  })

  for (const [name, method, path] of [
    ['Журнал изменений', 'POST', 'audit/search'],
    ['Список пользователей', 'GET', 'users'],
    ['Изменение справочника', 'POST', 'catalogs/application']
  ]) {
    it('Ограничение для пользователя: ' + name, async () => {
      const body = method === 'POST' ? { name: 'Viewer', version: '1' } : undefined
      await user.request(method, path, body, 403)
    })
  }

  it('Защита собственной учётной записи администратора', async () => {
    const { id_user } = await admin.get('auth/session')
    await admin.delete('users/' + id_user, 400)
    assert.equal((await admin.get('auth/session')).role, 'администратор')
  })
})

describe('Справочники и учёт техники', () => {
  it('Добавление, изменение и удаление программы', async () => {
    const app = { name: 'Blender', version: '4.1' }
    await admin.post('catalogs/application', app, 204)
    const saved = (await applications()).find(row => row.name === app.name)
    assert.equal(saved.version, app.version)
    const path = 'catalogs/application/' + saved.id_application
    await admin.put(path, { ...app, version: '4.2' })
    assert.equal((await applications()).find(row => row.id_application === saved.id_application).version, '4.2')
    await admin.delete(path)
    assert.ok(!(await applications()).some(row => row.name === app.name))
  })

  it('Карточка ПК и его программы', async () => {
    const pc = await user.get('computers/' + data.first)
    assert.equal(pc.ram_capacity, 8)
    assert.deepEqual(pc.software.map(app => app.id_application), [data.python, data.editor])
  })

  it('Сведения о технике на плане этажа', async () => {
    const rows = await user.get('rooms/' + data.computer.id_room + '/computers')
    assert.deepEqual(ids(rows), [data.first])
    assert.equal(rows[0].app_count, 2)
  })

  it('Перемещение ПК и обновление состава ПО', async () => {
    const { id } = await admin.post('computers', data.computer)
    const path = 'computers/' + id
    try {
      const changes = { ...data.computer, id_room: data.otherRoom, apps: [data.editor] }
      const updated = await admin.put(path, changes, 200)
      assert.equal(updated.id, id)
      const pc = await user.get(path)
      assert.equal(pc.id_room, data.otherRoom)
      assert.deepEqual(pc.software.map(app => app.id_application), [data.editor])
    } finally {
      await admin.delete(path)
    }
    assert.ok(!ids(await search()).includes(id))
  })
})

describe('Ввод данных и целостность', () => {
  it('Повторная регистрация версии программы', async () => {
    const before = await applications()
    await admin.post('catalogs/application', { name: 'Python', version: '3.12.0' }, 409)
    assert.deepEqual(await applications(), before)
  })

  it('Удаление установленной программы', async () => {
    await admin.delete('catalogs/application/' + data.python, 409)
    assert.ok((await applications()).some(a => a.id_application === data.python))
  })

  for (const [name, disks] of [
    ['Сборка без накопителя', []],
    ['Нулевое количество дисков', [0]],
    ['Две строки одного накопителя', [1, 1]]
  ]) {
    it(name, async () => {
      const initial = await user.get('catalogs')
      const items = disks.map(quantity => ({ ...data.assembly.disks[0], quantity }))
      await admin.post('assemblies', { ...data.assembly, disks: items }, 400)
      const actual = await user.get('catalogs')
      assert.deepEqual(actual.assembly, initial.assembly)
      assert.deepEqual(actual.disks, initial.disks)
    })
  }

  it('Откат изменений сборки, закреплённой за ПК', async () => {
    const initial = await user.get('catalogs')
    await admin.put('assemblies/' + data.computer.id_assembly, {
      ...data.assembly, price: 60000, disks: [{ ...data.assembly.disks[0], quantity: 2 }]
    }, 400)
    const actual = await user.get('catalogs')
    assert.deepEqual(actual.assembly, initial.assembly)
    assert.deepEqual(actual.disks, initial.disks)
  })

  it('Неверные границы периода', async () => {
    await user.post('reports/3', { from: '2025-12-31', to: '2025-01-01' }, 400)
  })
})

describe('Поиск и отчёты', () => {
  it('Поиск по части названия без учёта регистра', async () => {
    const rows = await user.get('applications?text=pYtH')
    assert.deepEqual(rows.map(a => a.id_application), [data.python])
  })

  it('Совместный фильтр по аудитории и ПО', async () => {
    const filter = { mode: 'all', apps: [data.python, data.editor] }
    assert.deepEqual(ids(await search({ ...filter, room: data.computer.id_room })), [data.first])
    assert.deepEqual(await search({ ...filter, room: data.otherRoom }), [])
  })

  it('Компьютеры без выбранного приложения', async () => {
    assert.deepEqual(ids(await search({ mode: 'none', apps: [data.python] })), [data.second])
  })

  it('Количество и стоимость по аудиториям', async () => {
    const rows = await report(0)
    assert.equal(rows.length, 20)
    const room = rows.find(row => row.id_room === data.otherRoom)
    assert.equal(room.computer_count, 1)
    assert.equal(room.total_cost, data.assembly.price)
    assert.equal(rows.filter(row => row.total_cost === 0).length, 18)
  })

  it('Срок службы и приоритет внутри аудитории', async () => {
    const rows = await report(2)
    assert.deepEqual(ids(rows), [data.first, data.second])
    assert.ok(rows.every(row => row.years >= 5 && row.priority === 1))
  })

  it('Включение граничных дат в период закупки', async () => {
    const date = data.assembly.purchase_date
    const rows = await report(3, { from: date, to: date })
    assert.deepEqual(ids(rows), [data.first, data.second])
    assert.deepEqual(await report(3, { from: '2020-01-01', to: '2020-12-31' }), [])
  })

  it('Итоги по сотруднику', async () => {
    const rows = await report(5, { employee: data.computer.id_employee })
    assert.equal(rows.length, 2)
    assert.ok(rows.every(row => row.units === 2 && row.amount === 100000))
  })

  it('Изменение порога ОЗУ при оценке модернизации', async () => {
    const actions = async min => (await report(8, { min, cpus: [] })).map(row => row.action)
    assert.deepEqual(await actions(16), ['Замена', 'Замена'])
    assert.deepEqual(await actions(8), ['Наблюдение', 'Наблюдение'])
  })

  it('Группировка по объёму ОЗУ', async () => {
    const rows = await report(9, { low: 1 })
    assert.equal(rows.length, 2)
    assert.ok(rows.every(row => row.low === 1 && row.total === 1))
  })

  it('Годовые итоги с годом без закупок', async () => {
    assert.deepEqual(await report(10, { start: 2019, end: 2020 }), [
      { yr: 2019, total: 2, amount: 100000 },
      { yr: 2020, total: 0, amount: 0 }
    ])
  })
})

describe('Журнал изменений', () => {
  let id
  const path = 'catalogs/application'
  const app = { name: 'Scribus', version: '1.6.1' }
  const entry = async operation => {
    const rows = await audit(operation)
    const row = rows.find(r => (r.new_data ?? r.old_data).id_application === id)
    assert.ok(row, 'Нет записи журнала для ' + operation)
    assert.equal(row.operation, operation)
    assert.equal(row.app_login, 'admin')
    return row
  }

  before(async () => {
    await admin.post(path, app, 204)
    id = (await applications()).find(a => a.name === app.name).id_application
    await admin.put(path + '/' + id, { ...app, version: '1.6.2' })
    await admin.delete(path + '/' + id)
  })

  it('Добавление записи', async () => {
    const row = await entry('INSERT')
    assert.equal(row.old_data, null)
    assert.equal(row.new_data.version, app.version)
  })

  it('Старое и новое значения', async () => {
    const row = await entry('UPDATE')
    assert.equal(row.old_data.version, app.version)
    assert.equal(row.new_data.version, '1.6.2')
  })

  it('Удаление записи', async () => {
    const row = await entry('DELETE')
    assert.equal(row.old_data.version, '1.6.2')
    assert.equal(row.new_data, null)
  })
})


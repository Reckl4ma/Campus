export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить операцию.'
}

export async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const response = await fetch('/api/' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data, (_, value) => (value === '' ? null : value)) : undefined
  }).catch(() => {
    throw Error('Нет связи с сервером.')
  })

  if (!response.ok) {
    if (response.status === 401 && path !== 'auth/login') {
      window.dispatchEvent(new Event('session-ended'))
    }
    const result = await response.json().catch(() => null)
    const fallback =
      response.status === 429
        ? 'Слишком много попыток. Повторите через минуту.'
        : 'Не удалось выполнить запрос. Код ' + response.status
    throw Error(result?.error || fallback)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export function save<T>(path: string, id: number | undefined, fields: T) {
  return id ? request<void>(path + '/' + id, 'PUT', fields) : request<void>(path, 'POST', fields)
}

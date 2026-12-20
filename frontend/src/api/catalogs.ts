import { request, save } from './client'
import type { Catalogs, CatalogRow } from '@/models/Catalog'

export const getCatalogs = () => request<Catalogs>('catalogs')
export const saveEntry = (kind: string, id: number | undefined, fields: CatalogRow) =>
  save('catalogs/' + kind, id, fields)
export function remove(kind: string, id: number) {
  const paths: Record<string, string> = { computer: 'computers', user: 'users', assembly: 'assemblies' }
  return request<void>((paths[kind] ?? 'catalogs/' + kind) + '/' + id, 'DELETE')
}

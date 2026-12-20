import { save } from './client'
import type { Assembly } from '@/models/Catalog'
export const saveAssembly = (id: number | undefined, fields: Assembly) => save('assemblies', id, fields)

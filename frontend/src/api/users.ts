import { request, save } from './client'
import type { User, Account } from '@/models/Catalog'
export const getUsers = () => request<User[]>('users')
export const saveUser = (id: number | undefined, account: Account) => save('users', id, account)

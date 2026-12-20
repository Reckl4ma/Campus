import { request } from './client'
import type { User } from '@/models/Catalog'

export const session = () => request<User>('auth/session')
export const signIn = (login: string, password: string) =>
  request<User>('auth/login', 'POST', { login, password })
export const signOut = () => request<void>('auth/logout', 'POST')

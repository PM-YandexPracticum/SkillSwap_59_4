import type { User } from '@/shared/types'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'

const BASE_URL = '/db'
const REGISTERED_USER_PREFIX = LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX

export async function fetchUsers(): Promise<User[]> {
  const response = await fetch(`${BASE_URL}/users.json`)
  if (!response.ok) throw new Error('Failed to fetch users')
  const mockUsers = (await response.json()) as User[]
  return [...readRegisteredUsers(), ...mockUsers]
}

export async function fetchUserById(id: string): Promise<User | undefined> {
  const users = await fetchUsers()
  return users.find((user) => user.id === id)
}

function isUser(data: unknown): data is User {
  if (!data || typeof data !== 'object') return false
  const user = data as Record<string, unknown>
  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.cityId === 'string' &&
    Array.isArray(user.interestIds)
  )
}

export function readRegisteredUsers(): User[] {
  try {
    const users: User[] = []
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(REGISTERED_USER_PREFIX)) continue
      const raw = localStorage.getItem(key)
      if (raw === null) continue
      const data: unknown = JSON.parse(raw)
      if (isUser(data) && !users.some((u) => u.id === data.id)) users.push(data)
    }
    return users
  } catch {
    return []
  }
}

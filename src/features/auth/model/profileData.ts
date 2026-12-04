import { fetchUsers } from '@/api/users'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import type { AuthUser, User } from '@/shared/types'

export type ProfileFields = Pick<
  User,
  'email' | 'name' | 'birthDate' | 'gender' | 'cityId' | 'description' | 'avatarUrl'
>

type Account = Pick<AuthUser, 'id' | 'email'>
type SessionProfile = Omit<AuthUser, 'token'>
type ProfileErrors = Partial<Record<'name' | 'email' | 'birthDate', string>>

export const normalizeEmail = (email: string) => email.trim().toLowerCase()
const registeredKey = (email: string) =>
  LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX + normalizeEmail(email)
const mockKey = (id: string) => LOCAL_STORAGE_KEYS.MOCK_PROFILE_PREFIX + id

function fieldsOf(user: ProfileFields): ProfileFields {
  const { email, name, birthDate, gender, cityId, description, avatarUrl } = user
  return { email, name, birthDate, gender, cityId, description, avatarUrl }
}

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function hasProfileFields(data: unknown): data is ProfileFields {
  if (!data || typeof data !== 'object') return false
  const fields = data as Record<string, unknown>
  return (
    typeof fields.email === 'string' &&
    typeof fields.name === 'string' &&
    typeof fields.birthDate === 'string' &&
    ['male', 'female', 'unspecified'].some((value) => value === fields.gender) &&
    typeof fields.cityId === 'string' &&
    typeof fields.description === 'string' &&
    (fields.avatarUrl === null || typeof fields.avatarUrl === 'string')
  )
}

function readRegistered(account: Account) {
  const raw = localStorage.getItem(registeredKey(account.email))
  if (raw === null) return null

  const data = parse(raw)
  if (
    !hasProfileFields(data) ||
    !('id' in data) ||
    data.id !== account.id ||
    !('password' in data) ||
    typeof data.password !== 'string'
  ) {
    throw new Error('Не удалось прочитать сохранённый профиль')
  }
  return data
}

export async function fetchProfileUsers(): Promise<User[]> {
  const users = await fetchUsers()
  return users.map((user) => {
    const raw = localStorage.getItem(mockKey(user.id))
    if (raw === null) return user
    const saved = parse(raw)
    return hasProfileFields(saved) ? { ...user, ...fieldsOf(saved) } : user
  })
}

export async function isEmailTaken(rawEmail: string): Promise<boolean> {
  const email = normalizeEmail(rawEmail)
  if (localStorage.getItem(registeredKey(email)) !== null) return true
  return (await fetchProfileUsers()).some((user) => normalizeEmail(user.email) === email)
}

export async function readProfile(account: Account): Promise<ProfileFields> {
  const registered = readRegistered(account)
  if (registered) return fieldsOf(registered)
  const user = (await fetchProfileUsers()).find((item) => item.id === account.id)
  if (!user) throw new Error('Профиль пользователя не найден')
  return fieldsOf(user)
}

export function todayISO() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function validateProfile(profile: ProfileFields): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!profile.name.trim()) errors.name = 'Введите имя'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(profile.email.trim())) {
    errors.email = 'Введите корректную почту'
  }
  if (profile.birthDate) {
    const date = new Date(profile.birthDate + 'T00:00:00Z')
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== profile.birthDate ||
      profile.birthDate > todayISO()
    ) {
      errors.birthDate = 'Проверьте дату рождения'
    }
  }
  return errors
}

export async function saveProfile(
  account: Account,
  draft: ProfileFields,
  updateSession: (profile: SessionProfile) => void,
): Promise<ProfileFields> {
  const profile = {
    ...fieldsOf(draft),
    name: draft.name.trim(),
    email: normalizeEmail(draft.email),
  }
  const error = Object.values(validateProfile(profile))[0]
  if (error) throw new Error(error)

  const mocks = await fetchProfileUsers()
  const registered = readRegistered(account)
  if (!registered && !mocks.some((user) => user.id === account.id)) {
    throw new Error('Профиль пользователя не найден')
  }

  const oldKey = registeredKey(account.email)
  const newKey = registeredKey(profile.email)
  const otherRegistered =
    (!registered || newKey !== oldKey) && localStorage.getItem(newKey) !== null
  if (
    otherRegistered ||
    mocks.some((user) => user.id !== account.id && normalizeEmail(user.email) === profile.email)
  ) {
    throw new Error('Этот email уже зарегистрирован')
  }

  const target = registered ? newKey : mockKey(account.id)
  const previous = localStorage.getItem(target)
  const next = registered ? { ...registered, ...profile } : profile
  localStorage.setItem(target, JSON.stringify(next))
  try {
    updateSession({
      id: account.id,
      name: profile.name,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
    })
  } catch (cause) {
    if (previous === null) localStorage.removeItem(target)
    else localStorage.setItem(target, previous)
    throw cause
  }
  if (registered && oldKey !== newKey) localStorage.removeItem(oldKey)
  return profile
}

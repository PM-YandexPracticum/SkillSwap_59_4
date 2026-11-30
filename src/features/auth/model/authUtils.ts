import type { AuthUser, User } from '@/shared/types'
import { fetchUsers } from '@/api/users'
import { generateId } from '@/shared/lib/helpers'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'

/** Читает текущего авторизованного пользователя из localStorage */
export function getAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_USER)
    if (raw === null) return null

    const data: unknown = JSON.parse(raw)
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return null
    }

    const { id, name, email, avatarUrl, token } = data as Record<string, unknown>

    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      (avatarUrl !== null && typeof avatarUrl !== 'string') ||
      typeof token !== 'string' ||
      token.trim().length === 0
    ) {
      return null
    }

    return { id, name, email, avatarUrl, token }
  } catch {
    return null
  }
}

/** Сохраняет пользователя и mock-токен в localStorage */
export function saveAuthUser(
  { id, name, email, avatarUrl }: Omit<AuthUser, 'token'>,
  token = `mock_token_${id}`,
): AuthUser {
  const session = { id, name, email, avatarUrl, token }
  localStorage.setItem(LOCAL_STORAGE_KEYS.AUTH_USER, JSON.stringify(session))
  return session
}

/** Удаляет пользователя из localStorage (logout) */
export function clearAuthUser(): void {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_USER)
}

function getAppPath(value: string | null): string | null {
  if (!value?.startsWith('/')) return null

  try {
    const url = new URL(value, window.location.origin)

    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) {
      return null
    }

    return url.pathname + url.search + url.hash
  } catch {
    return null
  }
}

export function saveReturnUrl(path: string): void {
  const appPath = getAppPath(path)

  if (appPath !== null) {
    localStorage.setItem(LOCAL_STORAGE_KEYS.RETURN_URL, appPath)
  }
}

export function takeReturnUrl(): string | null {
  const path = localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.RETURN_URL)
  return getAppPath(path)
}

export type RegistrationInput = Omit<
  User,
  'id' | 'createdAt' | 'favoriteUserIds' | 'likesCount'
>

export class EmailTakenError extends Error {
  constructor() {
    super('Этот email уже зарегистрирован')
    this.name = 'EmailTakenError'
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

async function getPasswordVerifier(password: string, userId: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(userId),
      iterations: 600_000,
    },
    key,
    256,
  )

  const hex = Array.from(new Uint8Array(bits), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')

  return `v1:${hex}`
}

export async function registerUser(input: RegistrationInput): Promise<Omit<AuthUser, 'token'>> {
  const email = normalizeEmail(input.email)
  if (!email || !input.password) {
    throw new Error('Введите email и пароль')
  }

  const id = generateId()
  const storageKey = LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX + email
  const [mockUsers, passwordVerifier] = await Promise.all([
    fetchUsers(),
    getPasswordVerifier(input.password, id),
  ])

  const existsInMocks = mockUsers.some((user) => normalizeEmail(user.email) === email)
  if (existsInMocks || localStorage.getItem(storageKey) !== null) {
    throw new EmailTakenError()
  }

  const user: User = {
    id,
    email,
    password: passwordVerifier,
    name: input.name,
    avatarUrl: input.avatarUrl,
    birthDate: input.birthDate,
    gender: input.gender,
    cityId: input.cityId,
    description: input.description,
    interestIds: input.interestIds,
    favoriteUserIds: [],
    likesCount: 0,
    createdAt: new Date().toISOString(),
  }

  localStorage.setItem(storageKey, JSON.stringify(user))

  return { id, email, name: user.name, avatarUrl: user.avatarUrl }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Неверный email или пароль')
    this.name = 'InvalidCredentialsError'
  }
}

export async function loginUser(rawEmail: string, password: string): Promise<AuthUser> {
  const email = normalizeEmail(rawEmail)
  if (!email || !password) throw new InvalidCredentialsError()

  const storageKey = LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX + email
  const raw = localStorage.getItem(storageKey)

  if (raw === null) {
    const users = await fetchUsers()
    const user = users.find((item) => normalizeEmail(item.email) === email)

    if (!user || user.password !== password) throw new InvalidCredentialsError()

    return saveAuthUser({
      id: user.id,
      name: user.name,
      email,
      avatarUrl: user.avatarUrl,
    })
  }

  let record: unknown
  try {
    record = JSON.parse(raw)
  } catch {
    throw new InvalidCredentialsError()
  }

  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    throw new InvalidCredentialsError()
  }

  const { id, name, email: storedEmail, avatarUrl, password: verifier } =
    record as Record<string, unknown>

  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    storedEmail !== email ||
    typeof name !== 'string' ||
    (avatarUrl !== null && typeof avatarUrl !== 'string') ||
    typeof verifier !== 'string'
  ) {
    throw new InvalidCredentialsError()
  }

  const enteredVerifier = await getPasswordVerifier(password, id)
  if (enteredVerifier !== verifier) throw new InvalidCredentialsError()

  return saveAuthUser({ id, name, email, avatarUrl })
}
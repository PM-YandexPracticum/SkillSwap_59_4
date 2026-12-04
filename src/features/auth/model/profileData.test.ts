import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import type { User } from '@/shared/types'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import { getAuthUser, loginUser, registerUser, saveAuthUser } from './authUtils'
import { readProfile, saveProfile, validateProfile } from './profileData'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))

const mock: User = {
  id: 'mock-51',
  name: 'Лена',
  email: 'lena@example.test',
  password: 'demo-test',
  birthDate: '1997-04-12',
  gender: 'female',
  cityId: 'c1',
  description: 'Рисую',
  avatarUrl: null,
  interestIds: [],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2026-01-01',
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('crypto', webcrypto)
  vi.mocked(fetchUsers).mockResolvedValue([mock])
})
afterEach(() => vi.unstubAllGlobals())

it('загружает поля мока и использует новую почту при повторном входе', async () => {
  const account = await loginUser(mock.email, mock.password)
  const before = await readProfile(account)
  expect(before).not.toHaveProperty('password')
  const saved = await saveProfile(
    account,
    { ...before, email: ' NEW@example.test ', name: 'Елена' },
    (summary) => saveAuthUser(summary, account.token),
  )
  expect(saved.email).toBe('new@example.test')
  expect((await loginUser(saved.email, mock.password)).name).toBe('Елена')
  await expect(loginUser(mock.email, mock.password)).rejects.toThrow('Неверный email')
  await expect(registerUser({ ...mock, email: saved.email })).rejects.toThrow('уже зарегистрирован')
})

it('переносит запись зарегистрированного пользователя и сохраняет прежний пароль и токен', async () => {
  const input = { ...mock, name: 'Ирина', email: 'ira@example.test' }
  const registered = await registerUser(input)
  const account = saveAuthUser(registered, 'keep-this-token')
  const before = await readProfile(account)
  const saved = await saveProfile(
    account,
    { ...before, email: 'irina@example.test', description: 'Танцую' },
    (summary) => saveAuthUser(summary, account.token),
  )
  expect(getAuthUser()?.token).toBe('keep-this-token')
  expect(localStorage.getItem(LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX + input.email)).toBeNull()
  const again = await loginUser(saved.email, input.password)
  expect(again.id).toBe(registered.id)
  expect((await readProfile(again)).description).toBe('Танцую')
})

it('принимает свой адрес и отклоняет адрес другого пользователя без изменения профиля', async () => {
  const account = await loginUser(mock.email, mock.password)
  const before = await readProfile(account)
  await saveProfile(account, { ...before, email: mock.email.toUpperCase() }, () => {})
  await registerUser({ ...mock, email: 'busy@example.test' })
  await expect(
    saveProfile(account, { ...before, email: 'BUSY@example.test' }, () => {}),
  ).rejects.toThrow('уже зарегистрирован')
  expect(await readProfile(account)).toEqual(before)
})

it('откатывает правку, если обновление сессии не удалось', async () => {
  const before = await readProfile(mock)
  await expect(
    saveProfile(mock, { ...before, name: 'Новое имя' }, () => {
      throw new Error('Не удалось сохранить сессию')
    }),
  ).rejects.toThrow('сессию')
  expect(await readProfile(mock)).toEqual(before)
})

it('отклоняет пустое имя, неверную почту, несуществующую и будущую дату', () => {
  expect(
    validateProfile({ ...mock, name: ' ', email: 'ошибка', birthDate: '2025-02-30' }),
  ).toMatchObject({
    name: expect.any(String),
    email: expect.any(String),
    birthDate: expect.any(String),
  })
  expect(validateProfile({ ...mock, birthDate: '2999-01-01' }).birthDate).toBeTruthy()
})

import { afterEach, expect, it } from 'vitest'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import { getAuthUser, saveAuthUser, saveReturnUrl, takeReturnUrl } from './authUtils'

const sessionKey = LOCAL_STORAGE_KEYS.AUTH_USER

afterEach(() => {
  localStorage.removeItem(sessionKey)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.RETURN_URL)
})

it.each(['{}', '{'])('возвращает null для испорченной сессии %s', (raw) => {
  localStorage.setItem(sessionKey, raw)

  expect(getAuthUser()).toBeNull()
})

it('восстанавливает сохранённого пользователя вместе с токеном', () => {
  const savedUser = saveAuthUser({
    id: 'user-1',
    name: 'Анна',
    email: 'anna@example.test',
    avatarUrl: null,
  })

  expect(getAuthUser()).toEqual(savedUser)
})

it('запоминает полный путь и возвращает его один раз', () => {
  const path = '/skill/42?tab=reviews#comments'

  saveReturnUrl(path)

  expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBe(path)
  expect(takeReturnUrl()).toBe(path)
  expect(takeReturnUrl()).toBeNull()
})

it('очищает запись, если в ней оказался внешний адрес', () => {
  localStorage.setItem(LOCAL_STORAGE_KEYS.RETURN_URL, 'https://example.org/page')

  expect(takeReturnUrl()).toBeNull()
  expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBeNull()
})
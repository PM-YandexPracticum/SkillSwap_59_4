import { describe, it, expect } from 'vitest'
import { WEAK_PASSWORDS } from './weakPasswords'

describe('WEAK_PASSWORDS', () => {
  it('не пустой и содержит достаточно значений', () => {
    expect(WEAK_PASSWORDS.size).toBeGreaterThan(50)
  })

  it('все значения в нижнем регистре, без внешних пробелов и без дублей', () => {
    for (const entry of WEAK_PASSWORDS) {
      expect(entry).toBe(entry.toLowerCase())
      expect(entry).toBe(entry.trim())
    }
  })

  it.each(['12345678', 'password1', 'qwerty123', 'пароль123', 'parol123', 'artem123'])(
    'содержит известный слабый пароль %s',
    (entry) => {
      expect(WEAK_PASSWORDS.has(entry)).toBe(true)
    },
  )

  it('не содержит валидные сильные пароли', () => {
    expect(WEAK_PASSWORDS.has('Qwerty12!')).toBe(false)
    expect(WEAK_PASSWORDS.has('Tr0ub4dor&3')).toBe(false)
  })
})

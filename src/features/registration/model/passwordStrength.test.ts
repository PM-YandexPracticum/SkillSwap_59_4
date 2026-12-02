import { describe, it, expect } from 'vitest'
import { getPasswordStrength } from './passwordStrength'

describe('getPasswordStrength', () => {
  it('возвращает 0 для пустой строки', () => {
    expect(getPasswordStrength('')).toBe(0)
  })

  it('возвращает 0 для короткого пароля без критериев', () => {
    expect(getPasswordStrength('abc')).toBe(0)
  })

  it('не начисляет баллов за спецсимволы, пока длина меньше 8', () => {
    expect(getPasswordStrength('A1!')).toBe(0)
  })

  it('начисляет 2 балла: длина и строчные буквы', () => {
    expect(getPasswordStrength('abcdefgh')).toBe(2)
  })

  it('учитывает цифры', () => {
    expect(getPasswordStrength('abcdefg1')).toBe(3)
  })

  it('учитывает заглавные буквы', () => {
    expect(getPasswordStrength('Abcdefg1')).toBe(4)
  })

  it('не выходит за максимум 4', () => {
    expect(getPasswordStrength('Abcdefg1!')).toBe(4)
  })

  it('засчитывает кириллицу как буквы', () => {
    expect(getPasswordStrength('Пароль123')).toBe(4)
  })
})

export type Strength = 0 | 1 | 2 | 3 | 4

/**
 * Оценка надёжности пароля по 4 критериям:
 * длина от 8, строчные, заглавные, цифры/спецсимволы.
 */
function computeStrength(password: string): Strength {
  if (!password || password.length < 8) return 0

  let score: Strength = 1

  if (/[a-zа-яё]/.test(password)) score = (score + 1) as Strength
  if (/[A-ZА-ЯЁ]/.test(password)) score = (score + 1) as Strength
  if (/[\d\W]/.test(password)) score = (score + 1) as Strength

  return score
}

const strengthCache = new Map<string, Strength>()

export function getPasswordStrength(password: string): Strength {
  const cached = strengthCache.get(password)
  if (cached !== undefined) return cached

  const score = computeStrength(password)
  strengthCache.set(password, score)
  return score
}

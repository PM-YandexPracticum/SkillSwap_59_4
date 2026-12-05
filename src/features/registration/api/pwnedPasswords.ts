/**
 * Проверка пароля по базе утечек Pwned Passwords по схеме k-anonymity:
 * в сеть уходит только 5-символьный префикс SHA-1, полное сравнение
 * выполняется локально — сам пароль и его полный хеш не покидают браузер.
 * API: https://api.pwnedpasswords.com/range/{prefix}
 */

const RANGE_URL = 'https://api.pwnedpasswords.com/range/'
const PREFIX_LENGTH = 5

export async function getPasswordBreachCount(password: string): Promise<number> {
  const hash = await sha1Hex(password)
  const prefix = hash.slice(0, PREFIX_LENGTH).toUpperCase()
  const suffix = hash.slice(PREFIX_LENGTH).toUpperCase()

  const response = await fetch(`${RANGE_URL}${prefix}`, {
    headers: { 'Add-Padding': 'true' },
  })

  if (!response.ok) {
    throw new Error(`Pwned Passwords API responded with status ${response.status}`)
  }

  const text = await response.text()

  for (const line of text.split('\n')) {
    const [hashSuffix, count] = line.trim().split(':')
    if (hashSuffix === suffix) {
      return Number.parseInt(count, 10)
    }
  }

  return 0
}

async function sha1Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-1', data)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

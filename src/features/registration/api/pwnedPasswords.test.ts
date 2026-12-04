import { describe, it, expect, vi, afterEach } from 'vitest'
import { getPasswordBreachCount } from './pwnedPasswords'

// SHA-1('password') = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8,
// префикс '5BAA6' уходит в URL, сравнивается остаток '1E4C9B93F3F0682250B6CF8331B7EE68FD8'
const PASSWORD_SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8'

const successResponse = (suffix: string, count: number) =>
  new Response(`${suffix}:${count}\n${'A'.repeat(35)}:999\n`, { status: 200 })

// фабрика: новый Response на каждый вызов, иначе тело «прочитается» один раз
const stubFetch = (response: () => Response) => {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(response()))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('getPasswordBreachCount', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('возвращает количество вхождений, если пароль найден в утечках', async () => {
    stubFetch(() => successResponse(PASSWORD_SUFFIX, 3730471))

    expect(await getPasswordBreachCount('password')).toBe(3730471)
  })

  it('возвращает 0, если суффикс хеша не найден в ответе', async () => {
    stubFetch(() => successResponse('FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', 1))

    expect(await getPasswordBreachCount('definitely-not-broken-password')).toBe(0)
  })

  it('падает с ошибкой при ненулевом статусе ответа', async () => {
    stubFetch(() => new Response('', { status: 500 }))

    await expect(getPasswordBreachCount('password')).rejects.toThrow()
  })

  it('отправляет только 5-символьный префикс и заголовок Add-Padding', async () => {
    const fetchMock = stubFetch(() => successResponse(PASSWORD_SUFFIX, 3730471))

    await getPasswordBreachCount('password')

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/range\/[0-9A-F]{5}$/),
      expect.objectContaining({ headers: { 'Add-Padding': 'true' } }),
    )
  })

  it('выдаёт одинаковый префикс для одинаковых паролей', async () => {
    const fetchMock = stubFetch(() => successResponse(PASSWORD_SUFFIX, 1))

    await getPasswordBreachCount('same-password')
    await getPasswordBreachCount('same-password')

    expect(fetchMock.mock.calls[0][0]).toBe(fetchMock.mock.calls[1][0])
  })

  it('выдаёт разный префикс для разных паролей', async () => {
    const fetchMock = stubFetch(() => successResponse(PASSWORD_SUFFIX, 1))

    await getPasswordBreachCount('password-one')
    await getPasswordBreachCount('password-two')

    expect(fetchMock.mock.calls[0][0]).not.toBe(fetchMock.mock.calls[1][0])
  })
})

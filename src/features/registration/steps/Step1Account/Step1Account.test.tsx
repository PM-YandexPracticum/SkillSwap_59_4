import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Step1Account } from './Step1Account'
import { getPasswordBreachCount } from '../../api/pwnedPasswords'

// --- Моки внешних зависимостей ---

const mockNavigate = vi.fn()
const mockSetStep1 = vi.fn()
const mockShowToast = vi.fn()

const mockState = {
  step1: { email: '', password: '' } as { email: string; password: string } | undefined,
}

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('../../model/useRegistration', () => ({
  useRegistration: () => ({
    data: { step1: mockState.step1 },
    setStep1: mockSetStep1,
  }),
}))

const mockFetchUsers = vi.fn()

vi.mock('@/api/users', () => ({
  fetchUsers: (url: string) => mockFetchUsers(url),
}))

vi.mock('@/shared/ui/Toast', () => ({
  useToast: () => ({ showToast: mockShowToast }),
}))

vi.mock('../../api/pwnedPasswords', () => ({
  getPasswordBreachCount: vi.fn(),
}))

const mockGetBreachCount = vi.mocked(getPasswordBreachCount)

// --- Хелперы ---

const renderStep1 = () => render(<Step1Account />)

const getEmail = () => screen.getByLabelText('Email')
const getPassword = () => screen.getByLabelText('Пароль')
const getSubmit = () => screen.getByRole('button', { name: /далее/i })

const typeValidData = async () => {
  await userEvent.type(getEmail(), 'fresh@example.com')
  await userEvent.type(getPassword(), 'Qwerty12!')
  await userEvent.tab()
}

beforeEach(() => {
  vi.clearAllMocks()
  mockGetBreachCount.mockReset().mockResolvedValue(0)
  mockFetchUsers.mockReset().mockResolvedValue([
    { email: 'taken@example.com', password: 'irrelevant' },
    { email: 'prokhorova.viktoriya2014@yandex.ru', password: 'irrelevant' },
  ])
  mockState.step1 = { email: '', password: '' }
})

// --- Тесты ---

describe('Step1Account', () => {
  it('рендерит форму: поля Email и Пароль, соцкнопки, разделитель и ссылку Войти', () => {
    renderStep1()

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Пароль')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /продолжить с google/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /продолжить с apple/i })).toBeInTheDocument()
    expect(screen.getByText(/или/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /войти/i })).toBeInTheDocument()
  })

  it('показывает тост «недоступно» при клике «Продолжить с Google»', async () => {
    renderStep1()

    await userEvent.click(screen.getByRole('button', { name: /продолжить с google/i }))

    expect(mockShowToast).toHaveBeenCalledWith({
      type: 'info',
      message: 'Регистрация через Google пока недоступна',
    })
  })

  it('показывает тост «недоступно» при клике «Продолжить с Apple»', async () => {
    renderStep1()

    await userEvent.click(screen.getByRole('button', { name: /продолжить с apple/i }))

    expect(mockShowToast).toHaveBeenCalledWith({
      type: 'info',
      message: 'Регистрация через Apple пока недоступна',
    })
  })

  it('показывает hint про 8 символов на пустом поле пароля', () => {
    renderStep1()

    expect(screen.getByText('Пароль должен содержать не менее 8 символов')).toBeInTheDocument()
  })

  it('скрывает hint, как только пользователь начал вводить пароль', async () => {
    renderStep1()

    await userEvent.type(getPassword(), 'a')

    expect(
      screen.queryByText('Пароль должен содержать не менее 8 символов'),
    ).not.toBeInTheDocument()
  })

  it('показывает ошибку при пароле короче 8 символов', async () => {
    renderStep1()

    await userEvent.type(getPassword(), 'short')
    await userEvent.tab() // blur

    expect(await screen.findByText('Пароль должен содержать не менее 8 знаков')).toBeInTheDocument()
  })

  it('показывает ошибку для популярного пароля', async () => {
    renderStep1()

    await userEvent.type(getPassword(), 'qwerty123')
    await userEvent.tab()

    expect(
      await screen.findByText('Этот пароль слишком популярный, придумайте другой'),
    ).toBeInTheDocument()
  })

  it('показывает ошибку для слишком простого пароля (8 строчных без других критериев)', async () => {
    renderStep1()

    await userEvent.type(getPassword(), 'abcdefgh')
    await userEvent.tab()

    expect(
      await screen.findByText(
        'Пароль слишком простой: добавьте заглавные буквы, цифры или спецсимволы',
      ),
    ).toBeInTheDocument()
  })

  it('показывает зелёную подпись «Надёжный пароль» для сильного пароля', async () => {
    renderStep1()

    await userEvent.type(getPassword(), 'Qwerty12!')

    expect(await screen.findByText('Надёжный пароль')).toBeInTheDocument()
    expect(
      screen.queryByText('Пароль должен содержать не менее 8 символов'),
    ).not.toBeInTheDocument()
  })

  it('показывает ошибку, если пароль найден в базе утечек', async () => {
    mockGetBreachCount.mockResolvedValue(1523)

    renderStep1()

    await userEvent.type(getEmail(), 'fresh@example.com')
    await userEvent.type(getPassword(), 'Qwerty12!')
    await userEvent.tab()

    expect(
      await screen.findByText('Этот пароль встречался в утечках, придумайте другой'),
    ).toBeInTheDocument()
  })

  it('не блокирует форму при ошибке проверки по базе утечек', async () => {
    mockGetBreachCount.mockRejectedValue(new Error('network error'))

    renderStep1()

    await userEvent.type(getEmail(), 'fresh@example.com')
    await userEvent.type(getPassword(), 'Qwerty12!')
    await userEvent.tab()

    expect(await screen.findByText(/надёжный пароль/i)).toBeInTheDocument()
    expect(getSubmit()).toBeEnabled()
  })

  it('блокирует кнопку «Далее» на пустой форме', () => {
    renderStep1()

    expect(getSubmit()).toBeDisabled()
  })

  it('остаётся заблокированной при слабом пароле и валидном email', async () => {
    renderStep1()

    await userEvent.type(getEmail(), 'fresh@example.com')
    await userEvent.type(getPassword(), 'abcdefgh')
    await userEvent.tab() // blur — запускаем реальную валидацию

    expect(getSubmit()).toBeDisabled()
  })

  it('активирует кнопку «Далее» при валидных данных', async () => {
    renderStep1()

    await typeValidData()

    expect(getSubmit()).toBeEnabled()
  })

  it('вызывает setStep1 и переходит на шаг 2 при сабмите валидной формы', async () => {
    renderStep1()

    await typeValidData()
    await userEvent.click(getSubmit())

    expect(mockSetStep1).toHaveBeenCalledWith({
      email: 'fresh@example.com',
      password: 'Qwerty12!',
    })
    expect(mockNavigate).toHaveBeenCalledWith('/register/step-2')
  })

  it('не переходит на шаг 2 при невалидной форме', async () => {
    renderStep1()

    await userEvent.type(getEmail(), 'fresh@example.com')
    await userEvent.type(getPassword(), 'weak')
    await userEvent.tab() // blur — реальная валидация вместо клика по заблокированной кнопке
    await userEvent.click(getSubmit())

    expect(mockNavigate).not.toHaveBeenCalledWith('/register/step-2')
  })

  it('показывает ошибку, если email уже занят в mock-базе', async () => {
    renderStep1()

    await userEvent.type(getEmail(), 'taken@example.com')
    await userEvent.type(getPassword(), 'Qwerty12!')
    await userEvent.tab() // blur email — запускает async-валидацию

    expect(await screen.findByText('Email уже используется')).toBeInTheDocument()
  })

  it('при сетевой ошибке проверки email показывает сообщение и позволяет отправить форму повторно', async () => {
    mockFetchUsers.mockRejectedValue(new Error('network error'))

    renderStep1()

    await typeValidData()
    await userEvent.click(getSubmit())

    expect(
      await screen.findByText(
        'Не удалось проверить email. Проверьте соединение и попробуйте ещё раз.',
      ),
    ).toBeInTheDocument()
    expect(mockShowToast).toHaveBeenCalledWith({
      type: 'error',
      message: 'Не удалось проверить email. Проверьте соединение и попробуйте ещё раз.',
    })
    expect(mockNavigate).not.toHaveBeenCalledWith('/register/step-2')

    // сеть восстановилась — повторная отправка проходит
    mockFetchUsers.mockResolvedValue([
      { email: 'taken@example.com', password: 'irrelevant' },
      { email: 'prokhorova.viktoriya2014@yandex.ru', password: 'irrelevant' },
    ])
    await userEvent.click(getSubmit())

    expect(mockSetStep1).toHaveBeenCalledWith({
      email: 'fresh@example.com',
      password: 'Qwerty12!',
    })
    expect(mockNavigate).toHaveBeenCalledWith('/register/step-2')
  })

  it('переводит на /login по клику «Войти»', async () => {
    renderStep1()

    await userEvent.click(screen.getByRole('button', { name: /войти/i }))

    expect(mockNavigate).toHaveBeenCalledWith('/login')
  })

  it('восстанавливает сохранённые значения при возврате на шаг', async () => {
    mockState.step1 = { email: 'fresh@example.com', password: 'Qwerty12!' }

    renderStep1()

    expect(getEmail()).toHaveValue('fresh@example.com')
    expect(getPassword()).toHaveValue('Qwerty12!')

    // даём асинхронным эффектам компонента (валидация email/пароля) завершиться внутри act
    await act(async () => {})
  })

  it('сохраняет данные при уходе на шаг 2 и восстанавливает их при возврате', async () => {
    renderStep1()
    await typeValidData()
    await userEvent.click(getSubmit())
    await act(async () => {})

    expect(mockSetStep1).toHaveBeenCalledWith({
      email: 'fresh@example.com',
      password: 'Qwerty12!',
    })

    cleanup()
    mockState.step1 = mockSetStep1.mock.calls[0][0]

    render(<Step1Account />)

    await act(async () => {})

    expect(screen.getByLabelText('Email')).toHaveValue('fresh@example.com')
    expect(screen.getByLabelText('Пароль')).toHaveValue('Qwerty12!')
  })

  describe('чёрный список паролей', () => {
    it.each([
      'qwerty123', // базовый кейс
      'QWERTY123', // регистр не важен
      '  qwerty123  ', // внешние пробелы не важны
      'пароль123', // кириллица
      'PAROL123', // транслит + регистр
    ])('блокирует пароль «%s» с сообщением о популярном пароле', async (weak) => {
      renderStep1()

      await userEvent.type(getEmail(), 'fresh@example.com')
      await userEvent.type(getPassword(), weak)
      await userEvent.tab()

      expect(
        await screen.findByText('Этот пароль слишком популярный, придумайте другой'),
      ).toBeInTheDocument()
    })

    it('не блокирует пароль, похожий на слабый из списка, если он проходит остальные проверки', async () => {
      renderStep1()

      await userEvent.type(getEmail(), 'fresh@example.com')
      await userEvent.type(getPassword(), 'qwerty123456')
      await userEvent.tab()

      // список не сработал — пароль не помечен как популярный
      expect(
        screen.queryByText('Этот пароль слишком популярный, придумайте другой'),
      ).not.toBeInTheDocument()
      // каскад дошёл до конца: сила в норме, утечек в моке нет — пароль принят
      expect(await screen.findByText('Надёжный пароль')).toBeInTheDocument()
      expect(getSubmit()).toBeEnabled()
    })
  })
})

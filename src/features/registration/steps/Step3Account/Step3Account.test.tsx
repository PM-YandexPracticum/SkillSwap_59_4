import { useEffect } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { Step3Account } from './Step3Account'
import {
  RegistrationProvider,
  type Step2Data,
  type Step3Data,
} from '../../model/RegistrationProvider'
import { useRegistration } from '../../model/useRegistration'
import { fetchCategories } from '@/api/categories'
import { saveCreatedSkill } from '@/api/skills'
import { registerAndSignIn } from '@/features/auth/model/authSlice'
import { EmailTakenError } from '@/features/auth/model/authUtils'
import { skillCreated } from '@/entities/skill/model/skillsSlice'
import type { Category } from '@/shared/types'

vi.mock('@/api/categories')
vi.mock('@/api/skills')
vi.mock('@/features/auth/model/authSlice', () => ({
  registerAndSignIn: vi.fn(),
}))
vi.mock('@/entities/skill/model/skillsSlice', () => ({
  skillCreated: vi.fn((skill: unknown) => ({ type: 'skills/skillCreated', payload: skill })),
}))
vi.mock('../../ui/OfferModal', () => ({
  OfferModal: ({ isOpen, onDone }: { isOpen: boolean; onDone: () => void }) =>
    isOpen ? <button onClick={onDone}>Готово</button> : null,
}))

// Стаб главной страницы: после «Готово» Step3Account переходит на ROUTES.HOME
// с state.showCreatedModal — там и показывается CreatedModal.
// Проверяем именно этот контракт, а не сам CreatedModal (он покрыт своим тестом).
function HomeStub() {
  const { state } = useLocation()
  return (state as { showCreatedModal?: boolean } | null)?.showCreatedModal ? (
    <p>Ваше предложение создано</p>
  ) : (
    <p>Главная страница</p>
  )
}

const categories: Category[] = [
  {
    id: 'music',
    name: 'Музыка',
    subcategories: [{ id: 'guitar', categoryId: 'music', name: 'Гитара' }],
  },
]

const SESSION = {
  id: 'user-1',
  name: 'Анна',
  email: 'anna@example.test',
  avatarUrl: null,
  token: 'test-token',
}

const mockRegisterAndSignIn = vi.mocked(registerAndSignIn)

function Seed({ step2, step3 }: { step2: Partial<Step2Data>; step3?: Partial<Step3Data> }) {
  const { setStep1, setStep2, setStep3 } = useRegistration()

  useEffect(() => {
    setStep1({ email: 'anna@example.test', password: 'Swap01pass!' })
    setStep2(step2)
    if (step3) setStep3(step3)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}

const emptyStep2: Partial<Step2Data> = { name: 'Анна', cityId: 'msk' }

const renderStep3 = (step2: Partial<Step2Data> = emptyStep2, step3?: Partial<Step3Data>) => {
  const store = configureStore({ reducer: { noop: () => ({}) } })

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/register/step-3']}>
        <RegistrationProvider>
          <Seed step2={step2} step3={step3} />
          <Routes>
            <Route path="/register/step-3" element={<Step3Account />} />
            <Route path="/" element={<HomeStub />} />
          </Routes>
        </RegistrationProvider>
      </MemoryRouter>
    </Provider>,
  )
}

const fillValidForm = async () => {
  await userEvent.type(screen.getByLabelText('Название навыка'), 'Гитара для начинающих')
  await userEvent.type(screen.getByLabelText('Описание'), 'Базовые аккорды и разбор простых песен')
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(fetchCategories).mockResolvedValue(categories)
  mockRegisterAndSignIn.mockImplementation(() => async () => SESSION)
})

describe('Step3Account > валидация', () => {
  it('показывает ошибки обязательных полей и не открывает модалку', async () => {
    renderStep3()

    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))

    expect(screen.getByText('Укажите название навыка')).toBeInTheDocument()
    expect(screen.getByText('Выберите категорию', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('Выберите подкатегорию', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('Описание должно быть не короче 10 символов')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('сбрасывает ошибку поля при исправлении значения', async () => {
    renderStep3()

    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(screen.getByText('Укажите название навыка')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Название навыка'), 'Гитара для начинающих')
    expect(screen.queryByText('Укажите название навыка')).not.toBeInTheDocument()
  })
})

describe('Step3Account > завершение регистрации', () => {
  it('передаёт в регистрацию интересы из шага 2 без дубликатов', async () => {
    renderStep3(
      {
        ...emptyStep2,
        wantedSkills: [
          { categoryId: 'music', subcategoryId: 'guitar' },
          { categoryId: 'music', subcategoryId: 'guitar' }, // дубликат
        ],
      },
      { categoryId: 'music', subcategoryId: 'guitar' },
    )

    await fillValidForm()
    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    await waitFor(() => expect(mockRegisterAndSignIn).toHaveBeenCalledTimes(1))
    expect(mockRegisterAndSignIn.mock.calls[0][0]).toMatchObject({
      email: 'anna@example.test',
      interestIds: ['guitar'],
    })
  })

  it('создаёт навык, сохраняет его и переводит на главную с модалкой', async () => {
    renderStep3(emptyStep2, {
      categoryId: 'music',
      subcategoryId: 'guitar',
      images: ['data:image/png;base64,fake'],
    })

    await fillValidForm()
    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    // навигация на главную с state.showCreatedModal — модалку рендерит HomeStub
    expect(await screen.findByText('Ваше предложение создано')).toBeInTheDocument()

    await waitFor(() =>
      expect(saveCreatedSkill).toHaveBeenCalledWith(
        expect.objectContaining({
          authorId: SESSION.id,
          title: 'Гитара для начинающих',
          categoryId: 'music',
          subcategoryId: 'guitar',
          imageUrls: ['data:image/png;base64,fake'],
          likesCount: 0,
        }),
      ),
    )

    await waitFor(() =>
      expect(skillCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          authorId: SESSION.id,
          title: 'Гитара для начинающих',
        }),
      ),
    )
  })

  it('показывает ошибку, если email уже занят', async () => {
    mockRegisterAndSignIn.mockImplementation(() => async () => {
      throw new EmailTakenError()
    })

    renderStep3(emptyStep2, { categoryId: 'music', subcategoryId: 'guitar' })
    await fillValidForm()
    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    expect(await screen.findByText('Этот email уже зарегистрирован')).toBeInTheDocument()
    expect(screen.queryByText('Ваше предложение создано')).not.toBeInTheDocument()
    expect(saveCreatedSkill).not.toHaveBeenCalled()
  })

  it('показывает общий текст ошибки при сбое сохранения', async () => {
    mockRegisterAndSignIn.mockImplementation(() => async () => {
      throw new Error('boom')
    })

    renderStep3(emptyStep2, { categoryId: 'music', subcategoryId: 'guitar' })
    await fillValidForm()
    await userEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
    await userEvent.click(screen.getByRole('button', { name: 'Готово' }))

    expect(await screen.findByText('Не удалось сохранить. Попробуйте позже')).toBeInTheDocument()
  })
})

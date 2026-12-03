import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { store } from '@/store'
import { RegistrationProvider } from '@/features/registration/model/RegistrationProvider'
import { RegistrationPage } from './RegistrationPage'

vi.mock('@/api/users', () => ({
  fetchUsers: vi.fn(() => Promise.resolve([])),
}))

function StepStub() {
  return <p>Step stub</p>
}

function renderRegistration(initialPath = '/register') {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/register"
            element={
              <RegistrationProvider>
                <RegistrationPage />
              </RegistrationProvider>
            }
          >
            <Route index element={<StepStub />} />
            <Route path="step-2" element={<StepStub />} />
            <Route path="step-3" element={<StepStub />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe('RegistrationPage', () => {
  it('отображает шапку, заголовок шага и прогресс', () => {
    renderRegistration()

    expect(screen.getByRole('img', { name: 'SkillSwap Logo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Шаг 1 из 3', level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Пройдено шагов: 0 из 3')).toBeInTheDocument()
    expect(screen.getByText('Step stub')).toBeInTheDocument()
  })

  it('на шаге 1 показывает приветственную панель с лампочкой и приветствием', () => {
    renderRegistration()

    expect(screen.getByText('Добро пожаловать в SkillSwap!')).toBeInTheDocument()
    expect(screen.getByText(/обменивайтесь знаниями и навыками/i)).toBeInTheDocument()
  })

  it('на шаге 2 меняет панель на «Расскажите немного о себе»', () => {
    renderRegistration('/register/step-2')

    expect(screen.getByText('Расскажите немного о себе')).toBeInTheDocument()
    expect(screen.queryByText('Добро пожаловать в SkillSwap!')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Шаг 2 из 3', level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Пройдено шагов: 1 из 3')).toBeInTheDocument()
  })

  it('на шаге 3 показывает «Шаг 3 из 3» и корректный прогресс', () => {
    renderRegistration('/register/step-3')

    expect(screen.getByRole('heading', { name: 'Шаг 3 из 3', level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Пройдено шагов: 2 из 3')).toBeInTheDocument()
  })
})

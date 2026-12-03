import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { RegistrationProvider } from '@/features/registration/model/RegistrationProvider'
import { RegistrationPage } from './RegistrationPage'

vi.mock('@/api/users', () => ({
  fetchUsers: vi.fn(() => Promise.resolve([])),
}))

function StepStub() {
  return <p>Step 1 stub</p>
}

function renderRegistration() {
  render(
    <MemoryRouter initialEntries={['/register']}>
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
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RegistrationPage', () => {
  it('отображает шапку, заголовок шага и прогресс', () => {
    renderRegistration()

    expect(screen.getByRole('img', { name: 'SkillSwap' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Шаг 1 из 3', level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Пройдено шагов: 0 из 3')).toBeInTheDocument()
    expect(screen.getByText('Step 1 stub')).toBeInTheDocument()
  })
})

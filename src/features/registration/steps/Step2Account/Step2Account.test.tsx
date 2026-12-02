import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { RegistrationProvider } from '../../model/RegistrationProvider'
import { Step2Account } from './Step2Account'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import type { Category, City } from '@/shared/types'

vi.mock('@/api/cities')
vi.mock('@/api/categories')

const cities: City[] = [{ id: 'msk', name: 'Москва' }]
const categories: Category[] = [
  {
    id: 'music',
    name: 'Музыка',
    subcategories: [{ id: 'guitar', categoryId: 'music', name: 'Гитара' }],
  },
]

// заглушка шага 3 с кнопкой «Назад» — чтобы замкнуть круг возврата
function Step3Stub() {
  const navigate = useNavigate()
  return (
    <div>
      <p>Шаг 3 из 3</p>
      <button onClick={() => navigate('/register/step-2')}>Назад</button>
    </div>
  )
}

const renderStep2 = () =>
  render(
    <MemoryRouter initialEntries={['/register/step-2']}>
      <RegistrationProvider>
        <Routes>
          <Route path="/register/step-2" element={<Step2Account />} />
          <Route path="/register/step-3" element={<Step3Stub />} />
        </Routes>
      </RegistrationProvider>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.mocked(fetchCities).mockResolvedValue(cities)
  vi.mocked(fetchCategories).mockResolvedValue(categories)
})

describe('Step2Account > фото профиля', () => {
  it('показывает выбранное фото и кнопку удаления', async () => {
    const user = userEvent.setup()
    renderStep2()

    expect(screen.getByRole('button', { name: 'Выбрать изображение' })).toBeInTheDocument()

    const file = new File(['fake image data'], 'avatar.png', { type: 'image/png' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, file)

    expect(await screen.findByRole('button', { name: 'Изменить изображение' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Удалить изображение 1' })).toBeInTheDocument()
  })

  it('сохраняет фото при уходе на шаг 3 и возврате', async () => {
    const user = userEvent.setup()
    renderStep2()

    const file = new File(['fake image data'], 'avatar.png', { type: 'image/png' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, file)
    expect(await screen.findByRole('button', { name: 'Изменить изображение' })).toBeInTheDocument()

    // чекбоксы живут внутри закрытого Dropdown — сначала открываем его
    await user.click(
      screen.getByRole('button', { name: 'Подкатегория навыков, которому хотите научиться' }),
    )
    await user.click(await screen.findByRole('checkbox', { name: 'Гитара' }))

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(await screen.findByText('Шаг 3 из 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Назад' }))

    expect(await screen.findByRole('button', { name: 'Изменить изображение' })).toBeInTheDocument()
  })
})

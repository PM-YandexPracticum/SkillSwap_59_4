import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { RegistrationProvider } from '../../model/RegistrationProvider'
import { Step2Account, isValidBirthDate } from './Step2Account'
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

const uploadAvatar = async (user: UserEvent) => {
  const file = new File(['fake image data'], 'avatar.png', {
    type: 'image/png',
  })
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  await user.upload(input, file)
  await screen.findByRole('button', { name: 'Изменить изображение' })
}

const pickBirthDate = async (user: UserEvent, day: string) => {
  await user.click(screen.getByLabelText('Дата рождения'))
  await user.selectOptions(screen.getByRole('combobox', { name: 'Месяц' }), '11')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Год' }), '1993')
  await user.click(await screen.findByRole('button', { name: `${day} декабря 1993 г.` }))
  await user.click(await screen.findByRole('button', { name: 'Выбрать' }))
}

const fillValidForm = async (user: UserEvent) => {
  await user.type(screen.getByLabelText('Имя'), 'Вик')
  await pickBirthDate(user, '17')
  await user.click(screen.getByRole('combobox', { name: 'Пол' }))
  await user.click(await screen.findByRole('option', { name: 'Мужской' }))
  await user.type(screen.getByRole('combobox', { name: 'Город' }), 'Мос')
  await user.click(await screen.findByRole('option', { name: 'Москва' }))

  await user.click(screen.getByRole('button', { name: 'Выберите подкатегорию' }))
  await user.click(await screen.findByRole('checkbox', { name: 'Гитара' }))
}

beforeEach(() => {
  vi.mocked(fetchCities).mockResolvedValue(cities)
  vi.mocked(fetchCategories).mockResolvedValue(categories)
})

describe('isValidBirthDate (формат YYYY-MM-DD)', () => {
  it('пропускает корректную дату', () => {
    expect(isValidBirthDate('1993-12-17')).toBe(true)
  })

  it('отбивает несуществующую дату', () => {
    expect(isValidBirthDate('2020-02-31')).toBe(false)
  })

  it('отбивает дату из будущего', () => {
    expect(isValidBirthDate('2999-01-01')).toBe(false)
  })

  it('отбивает строку не в формате YYYY-MM-DD', () => {
    expect(isValidBirthDate('17.12.1993')).toBe(false)
    expect(isValidBirthDate('')).toBe(false)
  })
})

describe('Step2Account > фото профиля', () => {
  it('показывает выбранное фото и кнопку удаления', async () => {
    const user = userEvent.setup()
    renderStep2()

    expect(screen.getByRole('button', { name: 'Выбрать изображение' })).toBeInTheDocument()
    await uploadAvatar(user)

    expect(screen.getByRole('button', { name: 'Удалить изображение 1' })).toBeInTheDocument()
  })

  it('сохраняет фото при уходе на шаг 3 и возврате', async () => {
    const user = userEvent.setup()
    renderStep2()

    await uploadAvatar(user)
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(await screen.findByText('Шаг 3 из 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Назад' }))

    expect(await screen.findByRole('button', { name: 'Изменить изображение' })).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Гитара' })).toBeInTheDocument()
  })
})

describe('Step2Account > валидация', () => {
  it('пустая форма — пять ошибок за один клик, навигации нет', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))

    expect(screen.getAllByRole('alert')).toHaveLength(5)
    expect(screen.getByText('Укажите имя')).toBeInTheDocument()
    expect(screen.getByText('Укажите дату рождения')).toBeInTheDocument()
    expect(screen.getByText('Укажите пол')).toBeInTheDocument()
    expect(screen.getByText('Выберите город')).toBeInTheDocument()
    expect(screen.getByText('Выберите хотя бы один навык')).toBeInTheDocument()
  })

  it('дата из календаря снимает ошибку даты, остальные остаются', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(screen.getByText('Укажите дату рождения')).toBeInTheDocument()

    await pickBirthDate(user, '17')
    await user.click(screen.getByRole('button', { name: 'Продолжить' }))

    expect(screen.queryByText('Укажите дату рождения')).not.toBeInTheDocument()
    expect(screen.queryByText('Некорректная дата рождения')).not.toBeInTheDocument()
    expect(screen.getByText('Укажите имя')).toBeInTheDocument()
  })

  it('ошибка снимается при исправлении поля', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(screen.getByText('Укажите имя')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Имя'), 'В')
    expect(screen.queryByText('Укажите имя')).not.toBeInTheDocument()
  })
})

describe('Step2Account > категории и подкатегории', () => {
  it('выбор подкатегории отмечает её категорию', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(screen.getByRole('button', { name: 'Выберите подкатегорию' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Гитара' }))

    expect(screen.getByRole('checkbox', { name: 'Гитара' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Музыка' }))
    expect(await screen.findByRole('checkbox', { name: 'Музыка' })).toBeChecked()
  })

  it('снятие категории снимает её подкатегории', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(screen.getByRole('button', { name: 'Выберите подкатегорию' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Гитара' }))

    await user.click(screen.getByRole('button', { name: 'Музыка' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Музыка' }))
    expect(screen.getByRole('checkbox', { name: 'Музыка' })).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Выберите подкатегорию' }))
    expect(screen.getByRole('checkbox', { name: 'Гитара' })).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Продолжить' }))
    expect(screen.getByText('Выберите хотя бы один навык')).toBeInTheDocument()
  })
})

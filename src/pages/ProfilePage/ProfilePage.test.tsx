import { configureStore } from '@reduxjs/toolkit'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { fetchCities } from '@/api/cities'
import { fetchUsers } from '@/api/users'
import { ProtectedRoute } from '@/app/providers/ProtectedRoute'
import authReducer from '@/features/auth/model/authSlice'
import { saveAuthUser } from '@/features/auth/model/authUtils'
import { ROUTES } from '@/shared/lib/constants'
import type { User } from '@/shared/types'
import { HeaderAuthActions } from '@/widgets/Header/HeaderAuthActions'
import ProfilePage from './index'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))

const user: User = {
  id: 'u51',
  name: 'Мария',
  email: 'maria@example.test',
  password: 'demo',
  birthDate: '1995-10-28',
  gender: 'female',
  cityId: 'c1',
  description: 'Люблю музыку',
  avatarUrl: null,
  interestIds: [],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2026-01-01',
}

function openProfile() {
  const store = configureStore({ reducer: { auth: authReducer } })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[ROUTES.PROFILE]}>
        <header>
          <HeaderAuthActions />
        </header>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
          </Route>
          <Route path={ROUTES.LOGIN} element={<h1>Вход</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  vi.mocked(fetchUsers).mockResolvedValue([user])
  vi.mocked(fetchCities).mockResolvedValue([
    { id: 'c1', name: 'Москва' },
    { id: 'c2', name: 'Казань' },
  ])
})

it('перенаправляет гостя на вход', async () => {
  openProfile()
  expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument()
  expect(fetchUsers).not.toHaveBeenCalled()
})

it('загружает личные данные пользователя под ProtectedRoute', async () => {
  saveAuthUser(user)
  openProfile()
  expect(await screen.findByLabelText('Имя')).toHaveValue(user.name)
  expect(screen.getByLabelText('Почта')).toHaveValue(user.email)
  expect(screen.getByLabelText('Дата рождения')).toHaveValue('28.10.1995')
  expect(screen.getByRole('combobox', { name: 'Пол' })).toHaveTextContent('Женский')
  expect(screen.getByRole('combobox', { name: 'Город' })).toHaveValue('Москва')
  expect(screen.getByLabelText('О себе')).toHaveValue(user.description)
})

it('обновляет шапку сразу и восстанавливает поля после повторного открытия', async () => {
  const actions = userEvent.setup()
  saveAuthUser(user)
  const view = openProfile()
  const name = await screen.findByLabelText('Имя')
  await actions.clear(name)
  await actions.type(name, 'Анна')
  await actions.click(screen.getByRole('combobox', { name: 'Город' }))
  await actions.click(screen.getByRole('option', { name: 'Казань' }))
  await actions.clear(screen.getByLabelText('О себе'))
  await actions.type(screen.getByLabelText('О себе'), 'Играю на гитаре')
  const photo = new File(['photo'], 'photo.png', { type: 'image/png' })
  await actions.upload(screen.getByLabelText('Загрузить изображение'), photo)
  const preview = await screen.findByAltText('Превью изображения 1')
  const newSrc = preview.getAttribute('src')
  expect(newSrc).toMatch(/^data:image\/png;base64,/)
  await actions.click(screen.getByRole('button', { name: 'Сохранить' }))

  const header = within(screen.getByRole('banner'))
  const button = await header.findByRole('button', { name: 'Анна' })
  expect(button.querySelector('img')).toHaveAttribute('src', newSrc)
  await screen.findByText('Изменения сохранены')

  view.unmount()
  openProfile()
  expect(await screen.findByLabelText('Имя')).toHaveValue('Анна')
  expect(screen.getByRole('combobox', { name: 'Город' })).toHaveValue('Казань')
  expect(screen.getByLabelText('О себе')).toHaveValue('Играю на гитаре')
  expect(screen.getByAltText('Превью изображения 1')).toHaveAttribute('src', newSrc)
})

it('оставляет прежнее имя в шапке при ошибке валидации', async () => {
  const actions = userEvent.setup()
  saveAuthUser(user)
  openProfile()
  await actions.clear(await screen.findByLabelText('Имя'))
  await actions.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(screen.getByText('Введите имя')).toBeInTheDocument()
  expect(
    within(screen.getByRole('banner')).getByRole('button', { name: 'Мария' }),
  ).toBeInTheDocument()
})

it('показывает четыре заглушки и возвращается к личным данным', async () => {
  const actions = userEvent.setup()
  saveAuthUser(user)
  openProfile()
  await screen.findByLabelText('Имя')
  const menu = within(screen.getByRole('navigation', { name: 'Разделы профиля' }))
  for (const title of ['Заявки', 'Мои обмены', 'Избранное', 'Мои навыки']) {
    await actions.click(menu.getByRole('button', { name: title }))
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    expect(screen.getByText('Раздел в разработке')).toBeInTheDocument()
  }
  await actions.click(menu.getByRole('button', { name: 'Личные данные' }))
  expect(screen.getByLabelText('Имя')).toHaveValue('Мария')
})

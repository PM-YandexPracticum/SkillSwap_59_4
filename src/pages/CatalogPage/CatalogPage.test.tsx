import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import { fetchSkills } from '@/api/skills'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import type { Skill, User } from '@/shared/types'
import CatalogPage from './index'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))
vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))
vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const users: User[] = Array.from({ length: 8 }, (_, index) => ({
  id: `user-${index}`,
  email: `user${index}@example.com`,
  password: 'password',
  name: `Пользователь ${index}`,
  avatarUrl: null,
  birthDate: '2000-01-01',
  gender: 'unspecified',
  cityId: 'city-1',
  description: '',
  interestIds: ['sub-1'],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2025-01-01',
}))

const skills: Skill[] = users.map((user, index) => ({
  id: `skill-${index}`,
  authorId: user.id,
  title: `Навык ${index}`,
  categoryId: '1',
  subcategoryId: 'sub-1',
  description: '',
  imageUrls: [],
  likesCount: index,
  createdAt: `2025-01-0${index + 1}`,
}))

function createTestStore() {
  return configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
    },
  })
}

function renderCatalog(store = createTestStore()) {
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()

  vi.mocked(fetchUsers).mockResolvedValue(users)
  vi.mocked(fetchSkills).mockResolvedValue(skills)

  vi.mocked(fetchCities).mockResolvedValue([{ id: 'city-1', name: 'Москва' }])

  vi.mocked(fetchCategories).mockResolvedValue([
    {
      id: '1',
      name: 'Бизнес и карьера',
      subcategories: [{ id: 'sub-1', categoryId: '1', name: 'Тайм-менеджмент' }],
    },
  ])
})

describe('CatalogPage', () => {
  it('показывает загрузку до получения данных', async () => {
    renderCatalog()

    expect(screen.getByRole('status', { name: 'Загрузка каталога' })).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(await screen.findAllByRole('article')).toHaveLength(6)
  })

  it('загружает данные в Redux и отображает шесть связанных карточек', async () => {
    const store = createTestStore()
    renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(store.getState().users.items).toEqual(users)
    expect(store.getState().skills.items).toEqual(skills)

    const popular = screen.getByRole('region', { name: 'Популярное' })
    const newest = screen.getByRole('region', { name: 'Новое' })

    expect(within(popular).getAllByRole('article')).toHaveLength(3)
    expect(within(newest).getAllByRole('article')).toHaveLength(3)

    const firstCard = within(popular).getAllByRole('article')[0]

    expect(within(firstCard).getByText('Пользователь 7')).toBeInTheDocument()

    expect(within(firstCard).getByText('Навык 7')).toBeInTheDocument()

    expect(within(firstCard).getByText(/Москва/)).toBeInTheDocument()

    expect(within(firstCard).getByText('Тайм-менеджмент')).toBeInTheDocument()

    expect(within(newest).queryByText('Навык 7')).not.toBeInTheDocument()

    expect(screen.queryByText('Навык 0')).not.toBeInTheDocument()
  })

  it('показывает меньше шести карточек, когда предложений мало', async () => {
    vi.mocked(fetchSkills).mockResolvedValue(skills.slice(0, 2))

    renderCatalog()

    expect(await screen.findAllByRole('article')).toHaveLength(2)

    expect(screen.queryByRole('region', { name: 'Новое' })).not.toBeInTheDocument()
  })

  it('показывает пустое состояние, если нет навыков', async () => {
    vi.mocked(fetchSkills).mockResolvedValue([])

    renderCatalog()

    expect(await screen.findByText('Нет предложений')).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('не выводит навык без соответствующего пользователя', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([])

    renderCatalog()

    expect(await screen.findByText('Нет предложений')).toBeInTheDocument()
  })

  it('показывает ошибку пользователей и повторяет только неудачный запрос', async () => {
    vi.mocked(fetchUsers).mockRejectedValueOnce(new Error('Ошибка пользователей'))

    renderCatalog()

    expect(await screen.findByText('Не удалось загрузить каталог')).toBeInTheDocument()

    expect(screen.getByText('Ошибка пользователей')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }))

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(fetchUsers).toHaveBeenCalledTimes(2)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })

  it('показывает ошибку загрузки навыков', async () => {
    vi.mocked(fetchSkills).mockRejectedValueOnce(new Error('Ошибка навыков'))

    renderCatalog()

    expect(await screen.findByText('Не удалось загрузить каталог')).toBeInTheDocument()

    expect(screen.getByText('Ошибка навыков')).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('не загружает пользователей и навыки повторно при возврате на страницу', async () => {
    const store = createTestStore()
    const firstRender = renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)

    firstRender.unmount()

    renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })
})

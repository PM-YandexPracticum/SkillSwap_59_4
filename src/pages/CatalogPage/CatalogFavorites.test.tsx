import { configureStore } from '@reduxjs/toolkit'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import { fetchSkills } from '@/api/skills'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import { saveAuthUser } from '@/features/auth/model/authUtils'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'
import { LOCAL_STORAGE_KEYS, ROUTES } from '@/shared/lib/constants'
import type { Skill, User } from '@/shared/types'
import CatalogPage from './index'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))
vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))
vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const author: User = {
  id: 'author-1',
  email: 'author@example.test',
  password: '',
  name: 'Иван',
  avatarUrl: null,
  birthDate: '2000-01-01',
  gender: 'male',
  cityId: 'city-1',
  description: '',
  interestIds: ['sub-1'],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2025-01-01',
}

const skill: Skill = {
  id: 'skill-1',
  authorId: author.id,
  title: 'Рисование',
  categoryId: '1',
  subcategoryId: 'sub-1',
  description: '',
  imageUrls: [],
  likesCount: 0,
  createdAt: '2025-01-01',
}

function createTestStore() {
  return configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })
}

function authorize() {
  saveAuthUser({
    id: 'current-user',
    name: 'Пользователь',
    email: 'user@example.test',
    avatarUrl: null,
  })
}

function renderCatalog(initialEntry = '/') {
  const store = createTestStore()

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={ROUTES.HOME} element={<CatalogPage />} />
          <Route path={ROUTES.LOGIN} element={<h1>Вход в аккаунт</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()

  vi.mocked(fetchUsers).mockResolvedValue([author])
  vi.mocked(fetchSkills).mockResolvedValue([skill])
  vi.mocked(fetchCities).mockResolvedValue([{ id: 'city-1', name: 'Москва' }])
  vi.mocked(fetchCategories).mockResolvedValue([
    {
      id: '1',
      name: 'Творчество',
      subcategories: [
        {
          id: 'sub-1',
          categoryId: '1',
          name: 'Рисование',
        },
      ],
    },
  ])
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('Избранное в каталоге', () => {
  it('добавляет карточку в избранное и меняет состояние кнопки', async () => {
    authorize()
    const user = userEvent.setup()

    renderCatalog()

    const button = await screen.findByRole('button', {
      name: 'Добавить в избранное',
    })

    expect(button).toHaveAttribute('aria-pressed', 'false')

    await user.click(button)

    expect(
      screen.getByRole('button', {
        name: 'Убрать из избранного',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Лайков: 1')).toHaveTextContent('1')

    expect(JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES) ?? '{}')).toEqual({
      'current-user': {
        favoriteUserIds: [author.id],
      },
    })
  })

  it('удаляет карточку из избранного повторным нажатием', async () => {
    authorize()
    const user = userEvent.setup()

    renderCatalog()

    await user.click(
      await screen.findByRole('button', {
        name: 'Добавить в избранное',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Убрать из избранного',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Добавить в избранное',
      }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('Лайков: 0')).toHaveTextContent('0')
  })

  it('toggles likes repeatedly without double counting', async () => {
    authorize()
    const user = userEvent.setup()

    renderCatalog()

    await user.click(
      await screen.findByRole('button', {
        name: 'Добавить в избранное',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Убрать из избранного',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Добавить в избранное',
      }),
    )

    expect(screen.getByLabelText('Лайков: 1')).toHaveTextContent('1')
    expect(JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES) ?? '{}')).toEqual({
      'current-user': {
        favoriteUserIds: [author.id],
      },
    })
  })

  it('восстанавливает активное сердечко после повторного открытия', async () => {
    authorize()
    const user = userEvent.setup()

    const firstRender = renderCatalog()

    await user.click(
      await screen.findByRole('button', {
        name: 'Добавить в избранное',
      }),
    )

    firstRender.unmount()

    renderCatalog()

    expect(
      await screen.findByRole('button', {
        name: 'Убрать из избранного',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Лайков: 1')).toHaveTextContent('1')
  })

  it('перенаправляет гостя на вход и сохраняет полный URL', async () => {
    const user = userEvent.setup()
    const path = '/?search=рисование#catalog'

    renderCatalog(path)

    await user.click(
      await screen.findByRole('button', {
        name: 'Добавить в избранное',
      }),
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Вход в аккаунт',
      }),
    ).toBeInTheDocument()

    expect(decodeURI(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL) ?? '')).toBe(path)

    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES)).toBeNull()
  })

  it('синхронизирует сердечки карточек одного автора', async () => {
    authorize()
    const user = userEvent.setup()

    vi.mocked(fetchSkills).mockResolvedValue([
      skill,
      { ...skill, id: 'skill-2', title: 'Живопись' },
    ])

    renderCatalog()

    const buttons = await screen.findAllByRole('button', {
      name: 'Добавить в избранное',
    })

    expect(buttons).toHaveLength(2)

    await user.click(buttons[0])

    const activeButtons = screen.getAllByRole('button', {
      name: 'Убрать из избранного',
    })

    expect(activeButtons).toHaveLength(2)

    activeButtons.forEach((button) => {
      expect(button).toHaveAttribute('aria-pressed', 'true')
    })
  })

  it('не сбрасывает выбранные фильтры при изменении избранного', async () => {
    authorize()
    const user = userEvent.setup()

    renderCatalog()

    const panel = await screen.findByRole('complementary', {
      name: 'Фильтры',
    })

    const city = within(panel).getByRole('checkbox', {
      name: 'Москва',
    })

    await user.click(city)

    expect(city).toBeChecked()

    await user.click(
      screen.getByRole('button', {
        name: 'Добавить в избранное',
      }),
    )

    expect(city).toBeChecked()
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })
})

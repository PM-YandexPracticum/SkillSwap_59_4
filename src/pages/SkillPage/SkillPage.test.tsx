import { configureStore } from '@reduxjs/toolkit'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { fetchCategories } from '@/api/categories'
import { fetchCities } from '@/api/cities'
import { fetchSkills } from '@/api/skills'
import { fetchUsers } from '@/api/users'
import skills, { loadSkills } from '@/entities/skill/model/skillsSlice'
import users, { loadUsers } from '@/entities/user/model/usersSlice'
import { LOCAL_STORAGE_KEYS, ROUTES } from '@/shared/lib/constants'
import type { Skill, User } from '@/shared/types'
import SkillPage from './index'
import authReducer from '@/features/auth/model/authSlice'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'
import { ToastProvider } from '@/shared/ui/Toast'
import { getNotifications } from '@/entities/notification/model/notificationStorage'

vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))
vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))
vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))

const author: User = {
  id: 'user-9',
  name: 'Иван',
  cityId: 'city-1',
  birthDate: '1996-10-04',
  avatarUrl: '/ivan.jpg',
  description: 'Учу держать ритм',
  interestIds: ['yoga'],
  gender: 'male',
  email: 'ivan@example.test',
  password: '',
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2020-01-01',
}
const skill: Skill = {
  id: 'skill-42',
  authorId: author.id,
  title: 'Игра на барабанах',
  description: 'Разберём ритм и сыграем дуэтом.',
  categoryId: 'art',
  subcategoryId: 'music',
  imageUrls: ['/drums.jpg', '/sticks.jpg'],
  likesCount: 0,
  createdAt: '2022-04-20',
}

function makeStore() {
  return configureStore({
    reducer: {
      skills,
      users,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })
}

function openSkill(id: string, store = makeStore()) {
  return render(
    <Provider store={store}>
      <ToastProvider>
        <MemoryRouter initialEntries={[`/skill/${id}`]}>
          <Routes>
            <Route path={ROUTES.SKILL} element={<SkillPage />} />
            <Route path={ROUTES.LOGIN} element={<h1>Вход</h1>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.removeItem(LOCAL_STORAGE_KEYS.NOTIFICATIONS)
  vi.mocked(fetchSkills).mockResolvedValue([skill])
  vi.mocked(fetchUsers).mockResolvedValue([author])
  vi.mocked(fetchCities).mockResolvedValue([{ id: 'city-1', name: 'Казань' }])
  vi.mocked(fetchCategories).mockResolvedValue([
    {
      id: 'art',
      name: 'Творчество',
      subcategories: [{ id: 'music', categoryId: 'art', name: 'Музыка' }],
    },
    {
      id: 'health',
      name: 'Здоровье',
      subcategories: [{ id: 'yoga', categoryId: 'health', name: 'Йога' }],
    },
  ])
})

it('при прямом открытии загружает навык, автора и их данные', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 3, 12))
  try {
    openSkill(skill.id)
    expect(screen.getByRole('status', { name: 'Загрузка навыка' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: skill.title })).toBeInTheDocument()
    expect(fetchSkills).toHaveBeenCalledTimes(1)
    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Казань, 29 лет')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: author.name })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Аватар.*Иван/ })).toHaveAttribute(
      'src',
      author.avatarUrl,
    )
    expect(screen.getByText('Творчество / Музыка')).toBeInTheDocument()
    expect(screen.getByText(skill.description)).toBeInTheDocument()
    expect(within(screen.getByRole('complementary')).getByText(skill.title)).toBeInTheDocument()
    expect(screen.getByText('Йога')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Предложить обмен' })).toBeEnabled()
  } finally {
    vi.useRealTimers()
  }
})

it('показывает неизвестный ID только после окончания загрузки', async () => {
  let finishUsers!: (value: User[]) => void
  vi.mocked(fetchUsers).mockReturnValue(
    new Promise((resolve) => {
      finishUsers = resolve
    }),
  )
  openSkill('missing')
  await act(async () => {
    await vi.mocked(fetchSkills).mock.results[0].value
  })
  expect(screen.getByRole('status')).toBeInTheDocument()
  expect(screen.queryByText('Навык не найден')).not.toBeInTheDocument()
  await act(async () => {
    finishUsers([author])
  })
  expect(await screen.findByRole('heading', { name: 'Навык не найден' })).toBeInTheDocument()
})

it('использует уже загруженные данные, пропускает пустую галерею', async () => {
  const store = makeStore()
  store.dispatch(loadSkills.fulfilled([{ ...skill, imageUrls: [] }], 'skills', undefined))
  store.dispatch(loadUsers.fulfilled([author], 'users', undefined))
  openSkill(skill.id, store)
  await screen.findByRole('heading', { name: skill.title })
  expect(fetchSkills).not.toHaveBeenCalled()
  expect(fetchUsers).not.toHaveBeenCalled()
  expect(screen.queryByRole('region', { name: 'Изображения навыка' })).not.toBeInTheDocument()
})

it('переключает фотографии и возвращается к первой', async () => {
  const user = userEvent.setup()
  openSkill(skill.id)
  const gallery = within(await screen.findByRole('region', { name: 'Изображения навыка' }))
  await user.click(gallery.getByRole('button', { name: 'Показать фото 2' }))
  expect(gallery.getByRole('img', { name: /фото 2 из 2/ })).toHaveAttribute('src', '/sticks.jpg')
  await user.click(gallery.getByRole('button', { name: 'Следующее фото' }))
  expect(gallery.getByRole('img', { name: /фото 1 из 2/ })).toHaveAttribute('src', '/drums.jpg')
})

it('сообщает об ошибке загрузки, если запрос завершился неуспешно', async () => {
  vi.mocked(fetchSkills).mockRejectedValue(new Error('offline'))
  openSkill(skill.id)
  expect(
    await screen.findByRole('heading', { name: 'Не удалось загрузить данные' }),
  ).toBeInTheDocument()
  expect(screen.queryByText('Навык не найден')).not.toBeInTheDocument()
})

it('листит все шесть фото, показывает +3 и открывает фото с миниатюры', async () => {
  const user = userEvent.setup()
  const photos = Array.from({ length: 6 }, (_, index) => `/photo-${index + 1}.jpg`)
  vi.mocked(fetchSkills).mockResolvedValue([{ ...skill, imageUrls: photos }])
  openSkill(skill.id)

  const gallery = within(await screen.findByRole('region', { name: 'Изображения навыка' }))
  const next = gallery.getByRole('button', { name: 'Следующее фото' })
  expect(gallery.getByText('+3')).toBeVisible()
  expect(gallery.getAllByRole('button', { name: /^Показать фото/ })).toHaveLength(3)
  next.focus()
  for (const photo of photos) {
    expect(gallery.getByRole('img')).toHaveAttribute('src', photo)
    await user.keyboard('{Enter}')
  }
  expect(gallery.getByRole('img')).toHaveAttribute('src', photos[0])
  await user.click(gallery.getByRole('button', { name: /^Показать фото 4/ }))
  expect(gallery.getByRole('img')).toHaveAttribute('src', photos[3])
  gallery.getByRole('button', { name: 'Предыдущее фото' }).focus()
  await user.keyboard(' ')
  expect(gallery.getByRole('img')).toHaveAttribute('src', photos[2])
})

it('выбирает по категории или подкатегории и даёт пролистать все похожие навыки', async () => {
  const user = userEvent.setup()
  const related = [
    { ...skill, id: 'a', subcategoryId: 'other' },
    { ...skill, id: 'b', categoryId: 'other' },
    { ...skill, id: 'c' },
    { ...skill, id: 'd' },
    { ...skill, id: 'e' },
  ]
  const unrelated = { ...skill, id: 'unrelated', categoryId: 'other', subcategoryId: 'other' }
  vi.mocked(fetchSkills).mockResolvedValue([skill, unrelated, ...related])
  openSkill(skill.id)

  const section = within(await screen.findByRole('region', { name: 'Похожие предложения' }))
  const hrefs = () =>
    section.getAllByRole('link', { name: 'Подробнее' }).map((lnk) => lnk.getAttribute('href'))
  expect(hrefs()).toEqual(['/skill/a', '/skill/b', '/skill/c', '/skill/d'])
  const next = section.getByRole('button', { name: 'Следующие предложения' })
  next.focus()
  await user.keyboard('{Enter}')
  expect(hrefs()).toEqual(['/skill/b', '/skill/c', '/skill/d', '/skill/e'])
  const prev = section.getByRole('button', { name: 'Предыдущие предложения' })
  prev.focus()
  await user.keyboard(' ')
  expect(hrefs()).toEqual(['/skill/a', '/skill/b', '/skill/c', '/skill/d'])
})

it('при единственном навыке показывает пустое состояние без карточек и стрелок', async () => {
  openSkill(skill.id)
  const section = within(await screen.findByRole('region', { name: 'Похожие предложения' }))
  expect(section.getByRole('heading', { name: 'Пока нет похожих предложений' })).toBeVisible()
  expect(section.queryByRole('link', { name: 'Подробнее' })).not.toBeInTheDocument()
  expect(section.queryByRole('button')).not.toBeInTheDocument()
})
it('перенаправляет гостя на страницу входа и сохраняет URL', async () => {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_USER)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.RETURN_URL)

  const user = userEvent.setup()
  openSkill(skill.id)

  await user.click(await screen.findByRole('button', { name: 'Предложить обмен' }))

  expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument()

  expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBe(`/skill/${skill.id}`)
})
it('создаёт предложение обмена со всеми ID и статусом pending', async () => {
  const currentUser = {
    ...author,
    id: 'user-10',
    name: 'Анна',
    email: 'anna@example.test',
  }

  const offeredSkill: Skill = {
    ...skill,
    id: 'skill-43',
    authorId: currentUser.id,
    title: 'Йога',
  }

  localStorage.removeItem(LOCAL_STORAGE_KEYS.REQUESTS)

  localStorage.setItem(
    LOCAL_STORAGE_KEYS.AUTH_USER,
    JSON.stringify({
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      avatarUrl: currentUser.avatarUrl,
      token: 'test-token',
    }),
  )

  vi.mocked(fetchUsers).mockResolvedValue([author, currentUser])
  vi.mocked(fetchSkills).mockResolvedValue([skill, offeredSkill])

  const user = userEvent.setup()
  openSkill(skill.id)

  await user.click(await screen.findByRole('button', { name: 'Предложить обмен' }))

  expect(await screen.findByRole('button', { name: 'Обмен предложен' })).toBeDisabled()

  const requests = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.REQUESTS) ?? '[]')

  expect(requests).toHaveLength(1)

  expect(requests[0]).toMatchObject({
    id: expect.any(String),
    fromUserId: currentUser.id,
    toUserId: author.id,
    offeredSkillId: offeredSkill.id,
    requestedSkillId: skill.id,
    status: 'pending',
  })

  expect(await screen.findByText(`Вы предложили обмен: ${skill.title}`)).toBeInTheDocument()
  const notifications = getNotifications(currentUser.id)

  expect(notifications).toHaveLength(1)

  expect(notifications[0]).toMatchObject({
    requestId: requests[0].id,
    title: `Вы предложили обмен: ${skill.title}`,
    message: 'Ожидайте ответа пользователя',
    isRead: false,
  })

  expect(getNotifications(author.id)).toHaveLength(0)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_USER)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.REQUESTS)
})
it('не создаёт повторное предложение и сохраняет состояние после повторного открытия страницы', async () => {
  const currentUser = {
    ...author,
    id: 'user-10',
    name: 'Анна',
    email: 'anna@example.test',
  }

  const offeredSkill: Skill = {
    ...skill,
    id: 'skill-43',
    authorId: currentUser.id,
    title: 'Йога',
  }

  localStorage.removeItem(LOCAL_STORAGE_KEYS.REQUESTS)

  localStorage.setItem(
    LOCAL_STORAGE_KEYS.AUTH_USER,
    JSON.stringify({
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      avatarUrl: currentUser.avatarUrl,
      token: 'test-token',
    }),
  )

  vi.mocked(fetchUsers).mockResolvedValue([author, currentUser])
  vi.mocked(fetchSkills).mockResolvedValue([skill, offeredSkill])

  const user = userEvent.setup()
  const { unmount } = openSkill(skill.id)

  await user.click(await screen.findByRole('button', { name: 'Предложить обмен' }))

  const button = await screen.findByRole('button', {
    name: 'Обмен предложен',
  })

  expect(button).toBeDisabled()

  await user.click(button)

  const requests = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.REQUESTS) ?? '[]')

  expect(requests).toHaveLength(1)

  unmount()
  openSkill(skill.id)

  expect(await screen.findByRole('button', { name: 'Обмен предложен' })).toBeDisabled()

  expect(JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.REQUESTS) ?? '[]')).toHaveLength(1)

  localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_USER)
  localStorage.removeItem(LOCAL_STORAGE_KEYS.REQUESTS)
})

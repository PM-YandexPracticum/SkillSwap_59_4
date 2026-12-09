import { configureStore } from '@reduxjs/toolkit'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchSkills } from '@/api/skills'
import usersReducer from '@/entities/user/model/usersSlice'
import authReducer from '@/features/auth/model/authSlice'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'
import { store } from '@/store'
import type { Skill } from './types'
import skillsReducer, { loadSkills } from './skillsSlice'
import {
  selectSkillById,
  selectSkills,
  selectSkillsByUserId,
  selectSkillsError,
  selectSkillsStatus,
} from './skillsSelectors'

vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))

const skill: Skill = {
  id: 'skill-1',
  authorId: 'user-1',
  title: 'Рисование акварелью',
  categoryId: 'category-1',
  subcategoryId: 'subcategory-1',
  description: 'Научу основам рисования',
  imageUrls: [],
  likesCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
}

const createTestStore = () =>
  configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })

describe('skillsSlice', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('имеет начальное состояние idle и подключён к общему Store', () => {
    const initialState = { items: [], status: 'idle', error: null }

    expect(skillsReducer(undefined, { type: 'unknown' })).toEqual(initialState)
    expect(store.getState().skills).toEqual(initialState)
  })

  it('при pending устанавливает loading и очищает предыдущую ошибку', () => {
    const failedState = skillsReducer(
      undefined,
      loadSkills.rejected(new Error('Ошибка загрузки'), 'request-1', undefined),
    )

    const state = skillsReducer(failedState, loadSkills.pending('request-2', undefined))

    expect(state).toEqual({ items: [], status: 'loading', error: null })
  })

  it('при fulfilled сохраняет навыки и устанавливает succeeded', () => {
    const state = skillsReducer(undefined, loadSkills.fulfilled([skill], 'request-1', undefined))

    expect(state).toEqual({ items: [skill], status: 'succeeded', error: null })
  })

  it('при rejected сохраняет сообщение об ошибке и устанавливает failed', () => {
    const state = skillsReducer(
      undefined,
      loadSkills.rejected(new Error('Ошибка загрузки'), 'request-1', undefined),
    )

    expect(state).toEqual({ items: [], status: 'failed', error: 'Ошибка загрузки' })
  })

  it('загружает навыки через API и не запускает параллельный запрос', async () => {
    const testStore = createTestStore()
    let resolveRequest: (skills: Skill[]) => void = () => {}
    const request = new Promise<Skill[]>((resolve) => {
      resolveRequest = resolve
    })
    vi.mocked(fetchSkills).mockReturnValueOnce(request)

    const loading = testStore.dispatch(loadSkills())
    expect(testStore.getState().skills.status).toBe('loading')
    await testStore.dispatch(loadSkills())
    expect(fetchSkills).toHaveBeenCalledTimes(1)

    resolveRequest([skill])
    await loading

    expect(testStore.getState().skills).toEqual({
      items: [skill],
      status: 'succeeded',
      error: null,
    })
  })

  it('сохраняет ошибку при неуспешном вызове API', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchSkills).mockRejectedValueOnce(new Error('Сервер недоступен'))

    await testStore.dispatch(loadSkills())

    expect(testStore.getState().skills).toEqual({
      items: [],
      status: 'failed',
      error: 'Сервер недоступен',
    })
  })

  it('позволяет повторить запрос после ошибки и очищает её', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchSkills)
      .mockRejectedValueOnce(new Error('Ошибка загрузки'))
      .mockResolvedValueOnce([skill])
    await testStore.dispatch(loadSkills())

    const retry = testStore.dispatch(loadSkills())
    expect(testStore.getState().skills.status).toBe('loading')
    expect(testStore.getState().skills.error).toBeNull()
    await retry

    expect(fetchSkills).toHaveBeenCalledTimes(2)
    expect(testStore.getState().skills.status).toBe('succeeded')
    expect(testStore.getState().skills.items).toEqual([skill])
    expect(testStore.getState().skills.error).toBeNull()
  })

  it('не загружает повторно успешно полученные данные', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchSkills).mockResolvedValue([skill])
    await testStore.dispatch(loadSkills())
    const loadedState = testStore.getState().skills

    await testStore.dispatch(loadSkills())

    expect(fetchSkills).toHaveBeenCalledTimes(1)
    expect(testStore.getState().skills).toBe(loadedState)
  })

  it('считает пустой массив успешным результатом и не повторяет загрузку', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchSkills).mockResolvedValue([])

    await testStore.dispatch(loadSkills())
    await testStore.dispatch(loadSkills())

    expect(fetchSkills).toHaveBeenCalledTimes(1)
    expect(testStore.getState().skills).toEqual({ items: [], status: 'succeeded', error: null })
  })

  it('возвращает все навыки и навык по ID', () => {
    const testStore = createTestStore()
    testStore.dispatch(loadSkills.fulfilled([skill], 'request-1', undefined))
    const state = testStore.getState()

    expect(selectSkills(state)).toBe(state.skills.items)
    expect(selectSkillById(state, 'skill-1')).toEqual(skill)
    expect(selectSkillById(state, 'missing')).toBeUndefined()
  })

  it('возвращает навыки конкретного автора, не изменяя Store', () => {
    const testStore = createTestStore()
    const otherSkill: Skill = { ...skill, id: 'skill-2', authorId: 'user-2' }
    const nextSkill: Skill = { ...skill, id: 'skill-3', title: 'Рисование карандашом' }
    testStore.dispatch(loadSkills.fulfilled([skill, otherSkill, nextSkill], 'request-1', undefined))
    const state = testStore.getState()

    const selected = selectSkillsByUserId(state, 'user-1')

    expect(selected).toEqual([skill, nextSkill])
    expect(selectSkillsByUserId(state, 'user-1')).toBe(selected)
    expect(selectSkillsByUserId(state, 'missing')).toEqual([])
    expect(state.skills.items).toEqual([skill, otherSkill, nextSkill])
    expect(Object.keys(state.skills).sort()).toEqual(['error', 'items', 'status'])
  })

  it('возвращает статус и ошибку через селекторы', () => {
    const testStore = createTestStore()
    expect(selectSkillsStatus(testStore.getState())).toBe('idle')
    expect(selectSkillsError(testStore.getState())).toBeNull()

    testStore.dispatch(loadSkills.rejected(new Error('Ошибка загрузки'), 'request-1', undefined))

    expect(selectSkillsStatus(testStore.getState())).toBe('failed')
    expect(selectSkillsError(testStore.getState())).toBe('Ошибка загрузки')
  })
})

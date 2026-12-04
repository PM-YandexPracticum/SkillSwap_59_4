import type { Skill, User } from '@/shared/types'
import type { FiltersValue } from '@/widgets/FiltersPanel'

export function matchesFilters(user: User, skill: Skill, filters: FiltersValue): boolean {
  const matchesGender = filters.gender === null || user.gender === filters.gender

  const matchesCity = filters.cityIds.length === 0 || filters.cityIds.includes(user.cityId)

  const matchesOfferedSkill = filters.subcategoryIds.includes(skill.subcategoryId)

  const matchesWantedSkill = user.interestIds.some((id) => filters.subcategoryIds.includes(id))

  const matchesSkill =
    filters.subcategoryIds.length === 0 ||
    (filters.mode === 'wantToLearn'
      ? matchesOfferedSkill
      : filters.mode === 'canTeach'
        ? matchesWantedSkill
        : matchesOfferedSkill || matchesWantedSkill)

  return matchesGender && matchesCity && matchesSkill
}
export function readFilters(params: URLSearchParams): FiltersValue {
  const mode = params.get('mode')
  const gender = params.get('gender')

  return {
    mode: mode === 'wantToLearn' || mode === 'canTeach' ? mode : 'all',
    subcategoryIds: params.getAll('subcategory'),
    gender: gender === 'male' || gender === 'female' ? gender : null,
    cityIds: params.getAll('city'),
  }
}
export function writeFilters(params: URLSearchParams, filters: FiltersValue): URLSearchParams {
  const nextParams = new URLSearchParams(params)

  nextParams.delete('mode')
  nextParams.delete('subcategory')
  nextParams.delete('gender')
  nextParams.delete('city')

  if (filters.mode !== 'all') {
    nextParams.set('mode', filters.mode)
  }

  if (filters.gender !== null) {
    nextParams.set('gender', filters.gender)
  }

  filters.subcategoryIds.forEach((id) => {
    nextParams.append('subcategory', id)
  })

  filters.cityIds.forEach((id) => {
    nextParams.append('city', id)
  })

  return nextParams
}

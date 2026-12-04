import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '@/store'
import type { Skill } from './types'

export const selectSkills = (state: RootState) => state.skills.items

export const selectSkillById = (state: RootState, skillId: Skill['id']) =>
  selectSkills(state).find((skill) => skill.id === skillId)

export const selectSkillsByUserId = createSelector(
  [selectSkills, (_state: RootState, userId: Skill['authorId']) => userId],
  (skills, userId) => skills.filter((skill) => skill.authorId === userId),
)

export const selectSkillsStatus = (state: RootState) => state.skills.status

export const selectSkillsError = (state: RootState) => state.skills.error

export const selectRelatedSkills = createSelector(
  [selectSkills, selectSkillById],
  (skills, current) => {
    if (!current) return []

    return skills.filter(
      (skill) =>
        skill.id !== current.id &&
        (skill.categoryId === current.categoryId || skill.subcategoryId === current.subcategoryId),
    )
  },
)

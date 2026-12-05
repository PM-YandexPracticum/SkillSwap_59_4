import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { fetchSkills } from '@/api/skills'
import type { LoadingStatus } from '@/shared/types'
import type { Skill } from './types'

export interface SkillsState {
  items: Skill[]
  status: LoadingStatus
  error: string | null
}

const initialState: SkillsState = {
  items: [],
  status: 'idle',
  error: null,
}

export const loadSkills = createAsyncThunk<Skill[], void, { state: { skills: SkillsState } }>(
  'skills/loadSkills',
  () => fetchSkills(),
  {
    condition: (_, { getState }) => {
      const { status } = getState().skills
      return status !== 'loading' && status !== 'succeeded'
    },
  },
)

const skillsSlice = createSlice({
  name: 'skills',
  initialState,
  reducers: {
    skillCreated(state, action: PayloadAction<Skill>) {
      state.items.unshift(action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSkills.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadSkills.fulfilled, (state, action) => {
        state.items = action.payload
        state.status = 'succeeded'
        state.error = null
      })
      .addCase(loadSkills.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'Не удалось загрузить навыки'
      })
  },
})

export const { skillCreated } = skillsSlice.actions

export default skillsSlice.reducer

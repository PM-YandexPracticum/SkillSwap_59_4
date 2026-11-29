import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { fetchUsers } from '@/api/users'
import type { LoadingStatus } from '@/shared/types'
import type { User } from './types'

export interface UsersState {
  items: User[]
  status: LoadingStatus
  error: string | null
}

const initialState: UsersState = {
  items: [],
  status: 'idle',
  error: null,
}

export const loadUsers = createAsyncThunk<User[], void, { state: { users: UsersState } }>(
  'users/loadUsers',
  () => fetchUsers(),
  {
    condition: (_, { getState }) => {
      const { status } = getState().users
      return status !== 'loading' && status !== 'succeeded'
    },
  },
)

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadUsers.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadUsers.fulfilled, (state, action) => {
        state.items = action.payload
        state.status = 'succeeded'
        state.error = null
      })
      .addCase(loadUsers.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'Не удалось загрузить пользователей'
      })
  },
})

export default usersSlice.reducer

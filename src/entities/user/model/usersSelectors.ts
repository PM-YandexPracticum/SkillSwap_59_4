import type { RootState } from '@/store'
import type { User } from './types'

export const selectUsers = (state: RootState) => state.users.items

export const selectUserById = (state: RootState, userId: User['id']) =>
  selectUsers(state).find((user) => user.id === userId)

export const selectUsersStatus = (state: RootState) => state.users.status

export const selectUsersError = (state: RootState) => state.users.error

import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser } from '@/shared/types'
import type { AppDispatch, RootState } from '@/store'
import { saveProfile, type ProfileFields } from './profileData'
import {
  clearAuthUser,
  getAuthUser,
  loginUser,
  registerUser,
  saveAuthUser,
  type RegistrationInput,
} from './authUtils'

type AuthState = {
  currentUser: AuthUser | null
}

const authSlice = createSlice({
  name: 'auth',
  initialState: (): AuthState => ({ currentUser: getAuthUser() }),
  reducers: {
    sessionChanged(state, action: PayloadAction<AuthUser | null>) {
      state.currentUser = action.payload
    },
  },
})

const { sessionChanged } = authSlice.actions
export default authSlice.reducer

export const selectCurrentUser = (state: RootState) => state.auth.currentUser

export const selectSessionStatus = (state: RootState) =>
  selectCurrentUser(state) === null ? 'guest' : 'authenticated'

export const signIn = (email: string, password: string) => async (dispatch: AppDispatch) => {
  const session = await loginUser(email, password)
  dispatch(sessionChanged(session))
  return session
}

export const registerAndSignIn = (input: RegistrationInput) => async (dispatch: AppDispatch) => {
  const profile = await registerUser(input)
  const session = saveAuthUser(profile)
  dispatch(sessionChanged(session))
  return session
}

export const signOut = () => (dispatch: AppDispatch) => {
  clearAuthUser()
  dispatch(sessionChanged(null))
}

export const syncSavedProfile =
  (profile: Omit<AuthUser, 'token'>) => (dispatch: AppDispatch, getState: () => RootState) => {
    const current = selectCurrentUser(getState())
    if (!current || current.id !== profile.id) return

    const session = saveAuthUser(profile, current.token)
    dispatch(sessionChanged(session))
  }

export const saveCurrentProfile =
  (draft: ProfileFields) => async (dispatch: AppDispatch, getState: () => RootState) => {
    const account = selectCurrentUser(getState())
    if (!account) throw new Error('Войдите в аккаунт')
    return saveProfile(account, draft, (profile) => {
      const active = selectCurrentUser(getState())
      if (
        active?.id !== account.id ||
        active.email !== account.email ||
        active.token !== account.token
      ) {
        throw new Error('Сессия изменилась. Откройте профиль заново')
      }
      dispatch(syncSavedProfile(profile))
    })
  }

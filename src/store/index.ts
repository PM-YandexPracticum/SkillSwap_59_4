import { configureStore } from '@reduxjs/toolkit'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'

export const store = configureStore({
  reducer: {
    users: usersReducer,
    skills: skillsReducer,
    auth: authReducer,
    favorites: favoritesReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

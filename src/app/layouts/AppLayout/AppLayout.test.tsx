import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import authReducer from '@/features/auth/model/authSlice'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it } from 'vitest'
import { AppLayout } from './index'

it('отображает вложенный маршрут внутри основной области страницы', () => {
  const store = configureStore({ reducer: { auth: authReducer } })

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/skill/42']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="skill/:id" element={<h1>Игра на гитаре</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )

  const main = screen.getByRole('main')
  expect(within(main).getByRole('heading', { name: 'Игра на гитаре' })).toBeInTheDocument()
})

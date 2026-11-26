import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it } from 'vitest'
import { AppLayout } from './index'

it('отображает вложенный маршрут внутри основной области страницы', () => {
  render(
    <MemoryRouter initialEntries={['/skill/42']}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="skill/:id" element={<h1>Игра на гитаре</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

  const main = screen.getByRole('main')
  expect(within(main).getByRole('heading', { name: 'Игра на гитаре' })).toBeInTheDocument()
})

import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import {
  addNotification,
  getNotifications,
} from '@/entities/notification/model/notificationStorage'
import { NotificationsMenu } from './NotificationsMenu'

const userId = 'user-1'

const notification = {
  id: 'notification-1',
  requestId: 'request-1',
  title: 'Вы предложили обмен',
  message: 'Ожидайте ответа пользователя',
  createdAt: new Date().toISOString(),
  isRead: false,
}

beforeEach(() => {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.NOTIFICATIONS)
})

it('показывает новое уведомление и счётчик', async () => {
  const user = userEvent.setup()

  render(<NotificationsMenu userId={userId} />)

  act(() => {
    addNotification(userId, notification)
  })

  expect(screen.getByText('1')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'уведомления' }))

  expect(screen.getByText(notification.title)).toBeInTheDocument()
  expect(screen.getByText(notification.message)).toBeInTheDocument()
})

it('отмечает все уведомления прочитанными', async () => {
  const user = userEvent.setup()

  addNotification(userId, notification)

  render(<NotificationsMenu userId={userId} />)

  await user.click(screen.getByRole('button', { name: 'уведомления' }))

  await user.click(screen.getByRole('button', { name: 'Прочитать все' }))

  expect(getNotifications(userId)[0].isRead).toBe(true)
  expect(screen.queryByText('1')).not.toBeInTheDocument()
  expect(screen.getByText('Нет новых уведомлений')).toBeInTheDocument()
})

it('очищает список уведомлений', async () => {
  const user = userEvent.setup()

  addNotification(userId, notification)

  render(<NotificationsMenu userId={userId} />)

  await user.click(screen.getByRole('button', { name: 'уведомления' }))

  await user.click(screen.getByRole('button', { name: 'Очистить' }))

  expect(getNotifications(userId)).toHaveLength(0)
  expect(screen.queryByText(notification.title)).not.toBeInTheDocument()
})

it('закрывает список по Escape', async () => {
  const user = userEvent.setup()

  render(<NotificationsMenu userId={userId} />)

  const button = screen.getByRole('button', {
    name: 'уведомления',
  })

  await user.click(button)
  await user.keyboard('{Escape}')

  expect(screen.queryByText('Новые уведомления')).not.toBeInTheDocument()
  expect(button).toHaveFocus()
})

it('закрывает список при клике вне блока', async () => {
  const user = userEvent.setup()

  render(
    <>
      <NotificationsMenu userId={userId} />
      <button type="button">Вне списка</button>
    </>,
  )

  await user.click(screen.getByRole('button', { name: 'уведомления' }))

  await user.click(screen.getByRole('button', { name: 'Вне списка' }))

  expect(screen.queryByText('Новые уведомления')).not.toBeInTheDocument()
})

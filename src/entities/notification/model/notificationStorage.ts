import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import type { Notification, NotificationsState } from './types'

export const NOTIFICATIONS_CHANGED_EVENT = 'skillswap:notifications-changed'

function isNotification(value: unknown): value is Notification {
  if (value === null || typeof value !== 'object') {
    return false
  }

  const item = value as Record<string, unknown>

  return (
    typeof item.id === 'string' &&
    typeof item.requestId === 'string' &&
    typeof item.title === 'string' &&
    typeof item.message === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.isRead === 'boolean'
  )
}

export function loadNotifications(): NotificationsState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.NOTIFICATIONS)

    if (raw === null) return {}

    const data: unknown = JSON.parse(raw)

    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(data).flatMap(([userId, value]) => {
        if (!Array.isArray(value)) return []

        return [[userId, value.filter(isNotification)]]
      }),
    )
  } catch {
    return {}
  }
}

export function saveNotifications(notifications: NotificationsState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications))

    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
  } catch (error) {
    console.error('Не удалось сохранить уведомления', error)
  }
}

export function getNotifications(userId: string): Notification[] {
  return loadNotifications()[userId] ?? []
}

export function addNotification(userId: string, notification: Notification): void {
  const notifications = loadNotifications()
  const current = notifications[userId] ?? []

  if (current.some((item) => item.requestId === notification.requestId)) {
    return
  }

  saveNotifications({
    ...notifications,
    [userId]: [notification, ...current],
  })
}

export function markAllAsRead(userId: string): void {
  const notifications = loadNotifications()

  saveNotifications({
    ...notifications,
    [userId]: (notifications[userId] ?? []).map((notification) => ({
      ...notification,
      isRead: true,
    })),
  })
}

export function clearNotifications(userId: string): void {
  const notifications = loadNotifications()

  saveNotifications({
    ...notifications,
    [userId]: [],
  })
}

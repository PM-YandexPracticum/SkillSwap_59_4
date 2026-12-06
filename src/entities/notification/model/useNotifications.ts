import { useEffect, useState } from 'react'
import {
  getNotifications,
  markAllAsRead,
  clearNotifications,
  NOTIFICATIONS_CHANGED_EVENT,
} from './notificationStorage'

export function useNotifications(userId: string) {
  const [notifications, setNotifications] = useState(() => getNotifications(userId))

  useEffect(() => {
    const updateNotifications = () => {
      setNotifications(getNotifications(userId))
    }

    updateNotifications()

    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, updateNotifications)

    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, updateNotifications)
    }
  }, [userId])

  const unreadCount = notifications.filter((notification) => !notification.isRead).length

  return {
    notifications,
    unreadCount,
    markAllAsRead: () => markAllAsRead(userId),
    clearNotifications: () => clearNotifications(userId),
  }
}

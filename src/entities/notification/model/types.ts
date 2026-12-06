export interface Notification {
  id: string
  requestId: string
  title: string
  message: string
  createdAt: string
  isRead: boolean
}

export type NotificationsState = Record<string, Notification[]>

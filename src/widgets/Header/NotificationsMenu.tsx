import { useEffect, useId, useRef, useState } from 'react'
import NotificationIcon from '@/shared/assets/icons/notification.svg'
import IdeaIcon from '@/shared/assets/icons/idea.svg'
import { IconButton } from '@/shared/ui/IconButton'
import { useNotifications } from '@/entities/notification/model/useNotifications'
import headerStyles from './Header.module.css'
import styles from './NotificationsMenu.module.css'

type NotificationsMenuProps = {
  userId: string
}

function formatNotificationDate(createdAt: string): string {
  const date = new Date(createdAt)
  const today = new Date()
  const yesterday = new Date()

  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return 'сегодня'
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return 'вчера'
  }

  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  })
}

export function NotificationsMenu({ userId }: NotificationsMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const { notifications, unreadCount, markAllAsRead, clearNotifications } = useNotifications(userId)

  const unreadNotifications = notifications.filter((notification) => !notification.isRead)

  const readNotifications = notifications.filter((notification) => notification.isRead)

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        rootRef.current?.querySelector('button')?.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div className={styles.root} ref={rootRef}>
      <IconButton
        className={`${headerStyles.headerIcon} ${styles.trigger}`}
        aria-label="уведомления"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <img className={headerStyles.notificationIcon} src={NotificationIcon} alt="" />
        {unreadCount > 0 && (
          <span className={styles.counter} aria-label={`Непрочитанных: ${unreadCount}`}>
            {unreadCount}
          </span>
        )}
      </IconButton>

      {isOpen && (
        <section id={panelId} className={styles.panel} aria-label="Список уведомлений">
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.heading}>Новые уведомления</h2>
              <button
                type="button"
                className={styles.action}
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
              >
                Прочитать все
              </button>
            </div>

            {unreadNotifications.length === 0 ? (
              <p className={styles.empty}>Нет новых уведомлений</p>
            ) : (
              <ul className={styles.list}>
                {unreadNotifications.map((notification) => (
                  <li key={notification.id} className={`${styles.item} ${styles.unread}`}>
                    <div className={styles.itemHeader}>
                      <div className={styles.textWithIcon}>
                        <img className={styles.ideaIcon} src={IdeaIcon} alt="" />
                        <div className={styles.notificationText}>
                          <h3 className={styles.title}>{notification.title}</h3>
                          <p className={styles.message}>{notification.message}</p>
                        </div>
                      </div>
                      <time className={styles.date} dateTime={notification.createdAt}>
                        {formatNotificationDate(notification.createdAt)}
                      </time>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.heading}>Просмотренные</h2>
              <button
                type="button"
                className={styles.action}
                onClick={clearNotifications}
                disabled={notifications.length === 0}
              >
                Очистить
              </button>
            </div>

            {readNotifications.length === 0 ? (
              <p className={styles.empty}>Нет просмотренных уведомлений</p>
            ) : (
              <ul className={styles.list}>
                {readNotifications.map((notification) => (
                  <li key={notification.id} className={styles.item}>
                    <div className={styles.itemHeader}>
                      <div className={styles.textWithIcon}>
                        <img className={styles.ideaIcon} src={IdeaIcon} alt="" />
                        <div className={styles.notificationText}>
                          <h3 className={styles.title}>{notification.title}</h3>
                          <p className={styles.message}>{notification.message}</p>
                        </div>
                      </div>
                      <time className={styles.date} dateTime={notification.createdAt}>
                        {formatNotificationDate(notification.createdAt)}
                      </time>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      )}
    </div>
  )
}

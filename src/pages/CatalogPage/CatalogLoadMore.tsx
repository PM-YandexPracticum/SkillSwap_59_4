import { useEffect, useRef, useState } from 'react'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { Loader } from '@/shared/ui/Loader'
import styles from './CatalogPage.module.css'

export function CatalogLoadMore({ onLoadMore }: { onLoadMore: () => void }) {
  const markerRef = useRef<HTMLDivElement>(null)
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null)
  const debouncedEntry = useDebounce(entry, 1000)

  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return

    const observer = new IntersectionObserver((entries) => {
      const latest = entries[entries.length - 1]
      setEntry(latest?.isIntersecting ? latest : null)
    })

    observer.observe(marker)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (entry && entry === debouncedEntry) onLoadMore()
  }, [entry, debouncedEntry, onLoadMore])

  return (
    <div ref={markerRef} className={styles.loadMore}>
      {entry && <Loader text="Загрузка карточек" />}
    </div>
  )
}

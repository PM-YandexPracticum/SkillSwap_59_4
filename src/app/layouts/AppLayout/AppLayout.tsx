import { Outlet } from 'react-router-dom'
import styles from './AppLayout.module.css'
import { Footer } from '@/widgets/Footer/Footer'
import { Header } from '@/widgets/Header/Header'

export function AppLayout() {
  return (
    <div className={styles.layout}>
      <Header />
      <main className={styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

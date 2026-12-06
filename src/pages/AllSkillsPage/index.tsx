import { SkillsList } from '@/widgets/SkillsList'
import styles from './AllSkillsPage.module.css'

export default function AllSkillsPage() {
  return (
    <section className={styles.page} aria-label="Все навыки">
      <SkillsList />
    </section>
  )
}

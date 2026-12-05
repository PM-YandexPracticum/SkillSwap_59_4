import { TeamMemberCard, team } from '../../entities/TeamMember'
import styles from './AboutPage.module.css'

export default function AboutPage() {
  return (
    <section className={styles.about}>
      <h1 className={styles.title}>Команда разработчиков SkillSwap</h1>
      <ul className={styles.grid}>
        {team.map((member) => (
          <li key={member.id} className={styles.item}>
            <TeamMemberCard member={member} />
          </li>
        ))}
      </ul>
    </section>
  )
}

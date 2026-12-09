import type { TeamMember } from '../types'
import styles from '../module/TeamMemberCard.module.css'

interface TeamMemberCardProps {
  member: TeamMember
}

export default function TeamMemberCard({ member }: TeamMemberCardProps) {
  const { firstName, lastName, role, photo, about, github } = member
  const fullName = `${lastName} ${firstName}`

  return (
    <article className={styles.memberCard}>
      <header className={styles.memberCardHead}>
        <img
          className={styles.memberCardPhoto}
          src={photo}
          alt={`Фото участника команды: ${fullName}`}
          width={40}
          height={40}
        />
        <div>
          <h2 className={styles.memberCardName}>{fullName}</h2>
          <p className={styles.memberCardRole}>Роль в проекте: {role}</p>
        </div>
      </header>

      <section className={styles.memberCardSection}>
        <h3 className={styles.memberCardLabel}>Обо мне:</h3>
        <p className={styles.memberCardAbout}>{about}</p>
      </section>

      <section className={styles.memberCardSection}>
        <h3 className={styles.memberCardLabel}>Связаться со мной:</h3>
        <a
          className={styles.memberCardLink}
          href={github}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.87.31-1.59.83-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.22 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.52.56.83 1.28.83 2.15 0 3.08-1.87 3.76-3.65 3.96.29.25.54.74.54 1.49v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0z"
            />
          </svg>
          {github}
        </a>
      </section>
    </article>
  )
}

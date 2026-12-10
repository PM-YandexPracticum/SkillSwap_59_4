import { Link } from 'react-router-dom'
import Logo from '../../shared/assets/logo/logo.svg'
import styles from './Footer.module.css'
import { ROUTES } from '../../shared/lib/constants'

const nav_links = [
  [
    { label: 'О проекте', to: ROUTES.ABOUT },
    { label: 'Все навыки', to: ROUTES.ALL_SKILLS },
  ],

  [
    { label: 'Контакты', to: '#' },
    { label: 'Блог', to: '/#' },
  ],

  [
    { label: 'Политика конфиденциальности', to: '#' },
    { label: 'Пользовательское соглашение', to: '#' },
  ],
]

export const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.logodiv}>
          <img src={Logo} alt="SkillSwap Logo" className={styles.logo} />
          <h1 className={styles.textlogo}>SkillSwap</h1>
        </div>
        <nav className={styles.navblock} aria-label="Навигация в подвале">
          {nav_links.map((group, index) => (
            <ul key={index} className={styles.listlinks}>
              {group.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={styles.link}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>

        <p className={styles.copyright}>SkillSwap — 2025</p>
      </div>
    </footer>
  )
}

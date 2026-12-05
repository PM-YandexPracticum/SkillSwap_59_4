import { render, screen, within } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import AboutPage from './AboutPage'
import { team } from '../../entities/TeamMember'

describe('AboutPage', () => {
  it('рендерит карточки всех участников', () => {
    render(<AboutPage />)
    expect(screen.getAllByRole('listitem')).toHaveLength(team.length)
    team.forEach((m) => {
      expect(
        screen.getByRole('heading', { name: `${m.lastName} ${m.firstName}` }),
      ).toBeInTheDocument()
    })
  })

  it('у фото есть alt-текст', () => {
    render(<AboutPage />)
    team.forEach((m) => {
      expect(
        screen.getByAltText(`Фото участника команды: ${m.lastName} ${m.firstName}`),
      ).toBeInTheDocument()
    })
  })

  it('GitHub-ссылка ведёт на профиль и открывается безопасно в новой вкладке', () => {
    render(<AboutPage />)
    const link = within(screen.getAllByRole('listitem')[0]).getByRole('link')
    expect(link).toHaveAttribute('href', team[0].github)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    expect(link.getAttribute('rel')).toContain('noreferrer')
  })
})

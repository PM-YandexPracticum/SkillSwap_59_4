import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/lib/constants'
import { Dropdown } from '@/shared/ui/Dropdown'
import { SkillsList } from '@/widgets/SkillsList'
import styles from './SkillsDropdown.module.css'

export function SkillsDropdown() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)

  const handleOpenChange = useCallback((value: boolean) => {
    setOpen(value)

    if (value) setRequested(true)
  }, [])

  return (
    <Dropdown
      panelLabel="Все навыки"
      rootClassName={styles.root}
      panelClassName={styles.panel}
      openOnHover
      open={open}
      onOpenChange={handleOpenChange}
      onClick={() => navigate(ROUTES.ALL_SKILLS)}
    >
      {requested && <SkillsList onSelect={() => setOpen(false)} />}
    </Dropdown>
  )
}

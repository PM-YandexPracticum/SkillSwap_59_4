import styles from './Header.module.css';
import { Link } from 'react-router-dom';
import Logo from '@/shared/assets/logo/logo.svg';
import Moon from '@/shared/assets/icons/moon.svg';
import SearchIcon from '@/shared/assets/icons/search.svg';

import { IconButton } from '@/shared/ui/IconButton';
import { SkillsDropdown } from './SkillsDropdown';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';
import { useAppSelector } from '@/store/hooks';
import { selectSessionStatus } from '@/features/auth/model/authSlice';
import { HeaderAuthActions } from './HeaderAuthActions';
import { HeaderGuestActions } from './HeaderGuestActions';


export function Header() {
  const navigate = useNavigate()
  const sessionStatus = useAppSelector(selectSessionStatus)

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Link onClick={() => navigate(ROUTES.HOME)} to="" className={styles.logolink}>
          <div className={styles.logodiv}>
            <img src={Logo} alt="SkillSwap Logo" className={styles.logo} />
            <h1 className={styles.textlogo}>SkillSwap</h1>
          </div>
        </Link>
        <div className={styles.buttonblock}>
          <Link to={'#'} className={styles.textlink}>
            О проекте
          </Link>
          <SkillsDropdown />
        </div>
      </div>
      <div className={styles.center}>
        <div className={styles.search}>
          <img src={SearchIcon} alt="" className={styles.searchicon} />
          <input
            className={styles.searchinput}
            type="search"
            placeholder="Искать навык"
            aria-label="Поиск навыка"
          />
        </div>
      </div>
      <div className={styles.themeicon}>
        <IconButton className={styles.iconmoon} aria-label="Добавить задачу">
          <img src={Moon} alt="" />
        </IconButton>
      </div>
      <div className={styles.right}>
        {sessionStatus === 'authenticated'? <HeaderAuthActions/> : <HeaderGuestActions/>}
      </div>
  </header>
  );
};

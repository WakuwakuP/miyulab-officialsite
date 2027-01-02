import { HomeLink } from 'components/parts/HomeLink'
import IconButton from 'components/parts/IconButton'
import { SiGithub, SiPleroma, SiX } from 'react-icons/si'

import styles from 'styles/components/containers/Footer.module.css'

export const Footer = () => (
  <footer className={styles.footer}>
    <div className={styles.contact}>
      <h3>Contact</h3>
      <ul>
        <IconButton href="https://twitter.com/waku_P" rel="me">
          <SiX size={'2rem'} title="X" />
        </IconButton>
        <IconButton href="https://pl.waku.dev/users/miyu" rel="me">
          <SiPleroma size={'2rem'} title="Pleroma" />
        </IconButton>
        <IconButton href="https://github.com/WakuwakuP" rel="me">
          <SiGithub size={'2rem'} title="GitHub" />
        </IconButton>
      </ul>
    </div>
    <div className={styles.copyright}>
      © 2022 <HomeLink>MiyuLab (WakuwakuP)</HomeLink>
    </div>
  </footer>
)

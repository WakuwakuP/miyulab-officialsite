import ContentCard from 'components/containers/ContentCard'
import Link from 'next/link'
import { LuArrowRight } from 'react-icons/lu'
import styles from 'styles/components/templates/Home.module.css'
import { type ContentModify } from 'types'
import { HomeSections } from './HomeSections'

interface HomeProps {
  contents: ContentModify[]
}

const Latest = ({ contents }: HomeProps) => (
  <>
    <h2>Latest</h2>
    <div className={styles.articles}>
      {contents.map((content) => (
        <ContentCard content={content} key={content.id} />
      ))}
      {contents.length === 0 && <p>現在、公開中の記事はありません。</p>}
    </div>
    <Link className={styles.more} href="/content/latest">
      記事一覧 <LuArrowRight aria-hidden="true" />
    </Link>
  </>
)

const Profile = () => (
  <>
    <h2>Profile</h2>
    <div className={styles.name}>
      <h3>みゆ</h3>
      <span>@waku_P</span>
    </div>
    <p className={styles.bio}>
      「この編成、友だちに見せたいな」
      <br />
      ゲーム中のそんなひとことが、
      <br />
      ツール作りのきっかけです。
    </p>
    <Link className={styles.more} href="/products">
      プロダクトを見る <LuArrowRight aria-hidden="true" />
    </Link>
  </>
)

export const Home = (props: HomeProps) => (
  <HomeSections latest={<Latest {...props} />} profile={<Profile />} />
)
